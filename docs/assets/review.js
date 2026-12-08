/* ==========================================================================
   评审意见面板 · review.js
   云服务：WorkBuddy Cloud Service（数据库 review_comments）
   --------------------------------------------------------------------------
   设计约束：
   1. 懒加载 —— 打开面板或页面空闲时才拉 SDK，正文渲染不被 CDN 阻塞。
   2. 优雅降级 —— SDK 加载失败 / 断网时，面板显示明确提示，文档本身仍 100% 可读。
   3. 样式自注入，仅作用于 #rc-root 子树，不影响宿主文档的既有样式。
   ========================================================================== */
(function () {
  'use strict';

  /* ---------------------------------------------------------------------
     1. 配置（publicConfig：可安全出现在前端代码中的公开值）
     --------------------------------------------------------------------- */
  var CFG = {
    endpoint: 'https://microwave-ablation-prd.app.workbuddy.host',
    oauthRelayBaseUrl: 'https://www.workbuddy.cn/v2/as/genie-baas/oauth',
    publishableKey: 'wbpk_2dLBBt2nFYl8XrVz1hpuFv_BxedTTDpSUKD4S9OCFrgzfC3wbeXwXv2',
    sdkUrl: 'https://cdn.jsdelivr.net/npm/@tencent-ai/workbuddy-cloud-sdk@dev/lib/index.global.js',
    table: 'review_comments'
  };

  var DOC_META = {
    prd: { name: '产品需求文档' },
    overview: { name: '平台能力概览' },
    'prd-process': { name: 'PRD 编写过程说明' },
    demo: { name: '可交互演示系统' },
    portal: { name: '交付物总览' }
  };

  var SEVERITY = [
    { key: 'blocker', label: '阻断', tone: '#fb6b6b', desc: '不解决无法进入下一阶段' },
    { key: 'major', label: '重要', tone: '#fbbf24', desc: '影响范围或工作量评估' },
    { key: 'normal', label: '一般', tone: '#3b82f6', desc: '表述、逻辑或细节问题' },
    { key: 'minor', label: '建议', tone: '#34d399', desc: '可选优化，不影响结论' }
  ];

  var SEV_MAP = {};
  SEVERITY.forEach(function (s) { SEV_MAP[s.key] = s; });

  /* ---------------------------------------------------------------------
     2. 上下文
     --------------------------------------------------------------------- */
  var script = document.currentScript;
  var docKey = (script && script.getAttribute('data-doc')) || 'prd';
  var docName = (DOC_META[docKey] || { name: '文档' }).name;

  var LS_AUTHOR = 'rc_author';
  var LS_TAG = 'rc_tag';

  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  var myTag = lsGet(LS_TAG);
  if (!myTag) {
    myTag = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    lsSet(LS_TAG, myTag);
  }

  /* ---------------------------------------------------------------------
     3. 状态
     --------------------------------------------------------------------- */
  var state = {
    ready: false,        // SDK 是否可用
    loading: false,      // SDK 是否在加载
    failed: false,       // 加载失败
    failMsg: '',
    open: false,
    rows: null,          // null = 尚未加载
    fetching: false,
    submitting: false,
    sort: 'new'          // new | severity
  };

  var cloud = null;

  /* ---------------------------------------------------------------------
     4. 样式
     --------------------------------------------------------------------- */
  var CSS = [
    '#rc-root{position:fixed;inset:0;z-index:2147483000;pointer-events:none;',
    'font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;',
    '-webkit-font-smoothing:antialiased;}',
    '#rc-root *{box-sizing:border-box;margin:0;padding:0}',

    /* 悬浮按钮 */
    '#rc-fab{position:fixed;right:22px;bottom:22px;pointer-events:auto;display:flex;align-items:center;gap:9px;',
    'padding:11px 16px;border-radius:999px;border:1px solid rgba(94,196,255,.45);cursor:pointer;',
    'background:linear-gradient(145deg,rgba(20,48,92,.96),rgba(8,20,42,.96));color:#dff1ff;',
    'font-size:13px;font-weight:600;letter-spacing:.2px;',
    'box-shadow:0 10px 28px rgba(2,8,20,.45),0 0 0 1px rgba(39,214,255,.10) inset;',
    'backdrop-filter:blur(14px);transition:transform .22s,border-color .22s,box-shadow .22s}',
    '#rc-fab:hover{transform:translateY(-2px);border-color:rgba(39,214,255,.8);',
    'box-shadow:0 14px 34px rgba(2,8,20,.55),0 0 20px rgba(39,214,255,.18)}',
    '#rc-fab svg{width:15px;height:15px;flex:none}',
    '#rc-fab .rc-cnt{font-family:ui-monospace,Menlo,monospace;font-size:11px;padding:1px 7px;border-radius:999px;',
    'background:rgba(39,214,255,.16);color:#8fe3ff;border:1px solid rgba(39,214,255,.28)}',
    '#rc-root.on #rc-fab{opacity:0;transform:translateY(10px) scale(.94);pointer-events:none}',

    /* 遮罩 */
    '#rc-mask{position:fixed;inset:0;background:rgba(2,8,20,.52);opacity:0;transition:opacity .25s;',
    'pointer-events:none;backdrop-filter:blur(2px)}',
    '#rc-root.on #rc-mask{opacity:1;pointer-events:auto}',

    /* 抽屉 */
    '#rc-panel{position:fixed;top:0;right:0;height:100%;width:min(440px,100vw);pointer-events:auto;',
    'display:flex;flex-direction:column;transform:translateX(100%);transition:transform .3s cubic-bezier(.2,.8,.3,1);',
    'background:linear-gradient(180deg,#081428 0%,#050e1e 100%);color:#e8f2ff;',
    'border-left:1px solid rgba(74,158,255,.24);box-shadow:-24px 0 60px rgba(2,8,20,.5)}',
    '#rc-root.on #rc-panel{transform:translateX(0)}',

    /* 头部 */
    '#rc-hd{padding:20px 20px 14px;border-bottom:1px solid rgba(74,158,255,.16);flex:none}',
    '#rc-hd .rc-k{font-family:ui-monospace,Menlo,monospace;font-size:10.5px;letter-spacing:1.6px;color:#27d6ff;',
    'display:flex;align-items:center;gap:7px}',
    '#rc-hd .rc-k::before{content:"";width:5px;height:5px;border-radius:50%;background:#27d6ff;box-shadow:0 0 8px #27d6ff}',
    '#rc-hd h3{font-size:16.5px;font-weight:650;margin-top:9px;display:flex;align-items:baseline;gap:9px}',
    '#rc-hd h3 em{font-style:normal;font-size:12px;color:#9db6d8;font-weight:400}',
    '#rc-close{position:absolute;top:18px;right:16px;width:30px;height:30px;border-radius:9px;border:1px solid rgba(74,158,255,.22);',
    'background:rgba(255,255,255,.03);color:#9db6d8;cursor:pointer;font-size:15px;line-height:1;display:grid;place-items:center}',
    '#rc-close:hover{color:#dff1ff;border-color:rgba(39,214,255,.5)}',
    '#rc-stat{display:flex;gap:14px;margin-top:13px;flex-wrap:wrap}',
    '#rc-stat span{font-size:11.5px;color:#9db6d8;display:flex;align-items:center;gap:5px}',
    '#rc-stat b{font-family:ui-monospace,Menlo,monospace;font-size:13px;color:#dff1ff;font-weight:600}',
    '#rc-stat i{width:6px;height:6px;border-radius:50%;display:block}',

    /* 表单 */
    '#rc-form{padding:16px 20px;border-bottom:1px solid rgba(74,158,255,.16);flex:none}',
    '.rc-row{display:flex;gap:10px;margin-bottom:10px}',
    '.rc-field{flex:1;min-width:0}',
    '.rc-lb{font-size:11px;color:#8aa2c4;letter-spacing:.4px;margin-bottom:5px;display:block}',
    '.rc-in,.rc-ta{width:100%;background:rgba(6,18,38,.9);border:1px solid rgba(74,158,255,.22);border-radius:9px;',
    'color:#e8f2ff;font-size:13px;padding:9px 11px;font-family:inherit;outline:none;transition:border-color .18s,box-shadow .18s}',
    '.rc-in:focus,.rc-ta:focus{border-color:rgba(39,214,255,.6);box-shadow:0 0 0 3px rgba(39,214,255,.10)}',
    '.rc-ta{resize:vertical;min-height:74px;line-height:1.7}',
    '.rc-in::placeholder,.rc-ta::placeholder{color:#5a7295}',
    '.rc-sev{display:flex;gap:6px}',
    '.rc-sev button{flex:1;padding:7px 0;border-radius:8px;border:1px solid rgba(74,158,255,.2);',
    'background:rgba(255,255,255,.02);color:#9db6d8;font-size:12px;cursor:pointer;transition:all .18s}',
    '.rc-sev button:hover{border-color:rgba(74,158,255,.45);color:#cfe4ff}',
    '.rc-sev button.sel{font-weight:650;color:#fff}',
    '.rc-foot{display:flex;align-items:center;justify-content:space-between;margin-top:11px;gap:10px}',
    '.rc-len{font-family:ui-monospace,Menlo,monospace;font-size:11px;color:#5a7295}',
    '.rc-len.over{color:#fb6b6b}',
    '.rc-sub{padding:9px 20px;border-radius:9px;border:none;cursor:pointer;font-size:12.8px;font-weight:650;',
    'color:#04202e;background:linear-gradient(145deg,#7fe9ff,#27d6ff);transition:filter .18s,opacity .18s}',
    '.rc-sub:hover{filter:brightness(1.08)}.rc-sub:disabled{opacity:.5;cursor:not-allowed;filter:none}',

    /* 列表 */
    '#rc-body{flex:1;overflow-y:auto;padding:14px 20px 30px;-webkit-overflow-scrolling:touch}',
    '#rc-body::-webkit-scrollbar{width:7px}',
    '#rc-body::-webkit-scrollbar-thumb{background:rgba(74,158,255,.25);border-radius:4px}',
    '#rc-sort{display:flex;align-items:center;justify-content:space-between;margin-bottom:11px}',
    '#rc-sort .rc-t{font-size:11.5px;color:#8aa2c4;letter-spacing:.4px}',
    '#rc-sort .rc-b{display:flex;gap:5px}',
    '#rc-sort button{font-size:11px;padding:4px 10px;border-radius:7px;cursor:pointer;',
    'border:1px solid rgba(74,158,255,.18);background:transparent;color:#8aa2c4}',
    '#rc-sort button.sel{color:#8fe3ff;border-color:rgba(39,214,255,.45);background:rgba(39,214,255,.08)}',

    '.rc-item{padding:12px 13px;border-radius:11px;margin-bottom:9px;',
    'background:linear-gradient(165deg,rgba(13,32,64,.62),rgba(6,16,36,.5));',
    'border:1px solid rgba(74,158,255,.15);border-left-width:2.5px}',
    '.rc-item.mine{border-color:rgba(39,214,255,.4);border-left-color:#27d6ff}',
    '.rc-it-hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:7px}',
    '.rc-badge{font-size:10.5px;padding:2px 8px;border-radius:6px;font-weight:600;letter-spacing:.3px}',
    '.rc-who{font-size:12.5px;color:#dff1ff;font-weight:600}',
    '.rc-loc{font-size:11px;color:#7d94b8;padding:1.5px 7px;border-radius:5px;background:rgba(74,158,255,.08);',
    'max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.rc-mine-tag{font-size:10px;color:#8fe3ff}',
    '.rc-time{margin-left:auto;font-family:ui-monospace,Menlo,monospace;font-size:10.5px;color:#5a7295}',
    '.rc-tx{font-size:13px;line-height:1.78;color:#c4d7ee;white-space:pre-wrap;word-break:break-word}',

    /* 空态 / 提示 */
    '.rc-empty{text-align:center;padding:46px 16px;color:#6b83a8;font-size:12.5px;line-height:1.9}',
    '.rc-empty svg{width:34px;height:34px;opacity:.4;margin:0 auto 12px;display:block}',
    '.rc-note{margin:0 0 12px;padding:11px 13px;border-radius:9px;font-size:12px;line-height:1.75;',
    'background:rgba(251,191,36,.07);border:1px solid rgba(251,191,36,.22);color:#e7c98a}',
    '.rc-note.bad{background:rgba(251,107,107,.07);border-color:rgba(251,107,107,.26);color:#f0a3a3}',
    '.rc-note button{margin-top:7px;display:inline-block;padding:4px 11px;border-radius:6px;cursor:pointer;',
    'font-size:11.5px;background:rgba(255,255,255,.06);border:1px solid currentColor;color:inherit}',
    '.rc-skel{height:60px;border-radius:11px;margin-bottom:9px;',
    'background:linear-gradient(90deg,rgba(74,158,255,.06),rgba(74,158,255,.12),rgba(74,158,255,.06));',
    'background-size:200% 100%;animation:rc-sk 1.2s infinite}',
    '@keyframes rc-sk{0%{background-position:200% 0}100%{background-position:-200% 0}}',

    /* Toast */
    '#rc-toast{position:fixed;left:50%;bottom:84px;transform:translate(-50%,14px);opacity:0;pointer-events:none;',
    'padding:10px 18px;border-radius:10px;font-size:12.8px;transition:opacity .22s,transform .22s;max-width:84vw;',
    'background:rgba(9,24,48,.97);border:1px solid rgba(74,158,255,.34);color:#dff1ff;',
    'box-shadow:0 12px 30px rgba(2,8,20,.5)}',
    '#rc-toast.on{opacity:1;transform:translate(-50%,0)}',
    '#rc-toast.err{border-color:rgba(251,107,107,.5);color:#ffc9c9}',

    '@media (max-width:560px){#rc-fab{right:14px;bottom:14px;padding:10px 14px;font-size:12px}',
    '#rc-hd,#rc-form{padding-left:16px;padding-right:16px}#rc-body{padding-left:16px;padding-right:16px}}',

    '@media print{#rc-root{display:none!important}}'
  ].join('');

  function injectCSS() {
    var st = document.createElement('style');
    st.setAttribute('data-rc', '1');
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ---------------------------------------------------------------------
     5. DOM 骨架
     --------------------------------------------------------------------- */
  var el = {};

  function buildDOM() {
    var root = document.createElement('div');
    root.id = 'rc-root';
    root.innerHTML = [
      '<div id="rc-mask"></div>',
      '<div id="rc-panel" role="dialog" aria-modal="true" aria-label="评审意见">',
      '  <div id="rc-hd" style="position:relative">',
      '    <div class="rc-k">REVIEW NOTES</div>',
      '    <h3>评审意见 <em>@' + esc(docName) + '</em></h3>',
      '    <div id="rc-stat"><span><i style="background:#27d6ff"></i>共 <b id="rc-n-all">–</b> 条</span>' +
           '<span><i style="background:#fb6b6b"></i>阻断 <b id="rc-n-blocker">–</b></span>' +
           '<span><i style="background:#fbbf24"></i>重要 <b id="rc-n-major">–</b></span></div>',
      '    <button id="rc-close" aria-label="关闭">✕</button>',
      '  </div>',
      '  <form id="rc-form" autocomplete="off">',
      '    <div class="rc-row">',
      '      <div class="rc-field"><label class="rc-lb" for="rc-author">昵称</label>',
      '        <input id="rc-author" class="rc-in" maxlength="40" placeholder="如：临床-张医生" required></div>',
      '      <div class="rc-field"><label class="rc-lb" for="rc-section">位置 / 章节</label>',
      '        <input id="rc-section" class="rc-in" maxlength="80" placeholder="如：§6.3 质控校准"></div>',
      '    </div>',
      '    <label class="rc-lb">重要度</label>',
      '    <div class="rc-sev" id="rc-sev">',
      SEVERITY.map(function (s, i) {
        return '<button type="button" data-sev="' + s.key + '" title="' + esc(s.desc) + '"' +
          (i === 2 ? ' class="sel" style="background:' + hexA(s.tone, .16) + ';border-color:' + hexA(s.tone, .55) + '"' : '') +
          '>' + s.label + '</button>';
      }).join(''),
      '    </div>',
      '    <div class="rc-field" style="margin-top:10px"><label class="rc-lb" for="rc-content">意见</label>',
      '      <textarea id="rc-content" class="rc-ta" maxlength="1000" placeholder="写清楚问题与建议，便于直接改文档" required></textarea></div>',
      '    <div class="rc-foot">',
      '      <span class="rc-len" id="rc-len">0 / 1000</span>',
      '      <button type="submit" class="rc-sub" id="rc-submit">提交意见</button>',
      '    </div>',
      '  </form>',
      '  <div id="rc-body"></div>',
      '</div>',
      '<button id="rc-fab" aria-label="打开评审意见面板">',
      '  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">',
      '    <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.6 9.6 0 0 1-3.9-.8L3 20.5l1.4-4.1A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4z"/></svg>',
      '  <span>评审意见</span><span class="rc-cnt" id="rc-cnt" hidden>0</span>',
      '</button>',
      '<div id="rc-toast"></div>'
    ].join('');
    document.body.appendChild(root);

    el.root = root;
    el.panel = root.querySelector('#rc-panel');
    el.mask = root.querySelector('#rc-mask');
    el.fab = root.querySelector('#rc-fab');
    el.cnt = root.querySelector('#rc-cnt');
    el.body = root.querySelector('#rc-body');
    el.form = root.querySelector('#rc-form');
    el.author = root.querySelector('#rc-author');
    el.section = root.querySelector('#rc-section');
    el.content = root.querySelector('#rc-content');
    el.len = root.querySelector('#rc-len');
    el.submit = root.querySelector('#rc-submit');
    el.sevBox = root.querySelector('#rc-sev');
    el.toast = root.querySelector('#rc-toast');
    el.nAll = root.querySelector('#rc-n-all');
    el.nBlocker = root.querySelector('#rc-n-blocker');
    el.nMajor = root.querySelector('#rc-n-major');

    el.author.value = lsGet(LS_AUTHOR) || '';
    renderBody();
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function hexA(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function toast(msg, isErr) {
    el.toast.textContent = msg;
    el.toast.className = isErr ? 'on err' : 'on';
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.toast.className = ''; }, 3200);
  }

  function fmtTime(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var p = function (n) { return n < 10 ? '0' + n : '' + n; };
    var now = new Date();
    var sameDay = d.toDateString() === now.toDateString();
    var hm = p(d.getHours()) + ':' + p(d.getMinutes());
    if (sameDay) return '今天 ' + hm;
    if (d.getFullYear() === now.getFullYear()) return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hm;
    return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
  }

  /* ---------------------------------------------------------------------
     6. 渲染
     --------------------------------------------------------------------- */
  function renderBody() {
    var h = '';

    if (state.failed) {
      h += '<div class="rc-note bad">云服务连接失败：' + esc(state.failMsg || '网络不可达') +
        '<br>当前处于离线状态，文档内容不受影响。' +
        '<button type="button" id="rc-retry">重试连接</button></div>';
    }

    if (state.rows === null) {
      if (state.failed) { el.body.innerHTML = h; bindRetry(); return; }
      h += '<div class="rc-skel"></div><div class="rc-skel"></div><div class="rc-skel"></div>';
      el.body.innerHTML = h;
      return;
    }

    h += '<div id="rc-sort"><span class="rc-t">共 ' + state.rows.length + ' 条意见</span>' +
      '<span class="rc-b"><button type="button" data-sort="new"' +
      (state.sort === 'new' ? ' class="sel"' : '') + '>最新</button>' +
      '<button type="button" data-sort="severity"' +
      (state.sort === 'severity' ? ' class="sel"' : '') + '>按重要度</button></span></div>';

    var rows = state.rows.slice();
    if (state.sort === 'severity') {
      var rank = { blocker: 0, major: 1, normal: 2, minor: 3 };
      rows.sort(function (a, b) {
        var d = (rank[a.severity] == null ? 9 : rank[a.severity]) - (rank[b.severity] == null ? 9 : rank[b.severity]);
        return d !== 0 ? d : (a.created_at < b.created_at ? 1 : -1);
      });
    }

    if (!rows.length) {
      h += '<div class="rc-empty">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">' +
        '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.6 9.6 0 0 1-3.9-.8L3 20.5l1.4-4.1A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4z"/></svg>' +
        '<div>还没有评审意见</div><div style="font-size:11.5px;color:#5a7295">提交第一条，其他人会立即看到</div></div>';
    } else {
      rows.forEach(function (r) {
        var s = SEV_MAP[r.severity] || SEV_MAP.normal;
        var mine = r.client_tag && r.client_tag === myTag;
        h += '<div class="rc-item' + (mine ? ' mine' : '') + '" style="border-left-color:' + s.tone + '">' +
          '<div class="rc-it-hd">' +
          '<span class="rc-badge" style="color:' + s.tone + ';background:' + hexA(s.tone, .13) + '">' + esc(s.label) + '</span>' +
          '<span class="rc-who">' + esc(r.author) + '</span>' +
          (r.section ? '<span class="rc-loc" title="' + esc(r.section) + '">' + esc(r.section) + '</span>' : '') +
          (mine ? '<span class="rc-mine-tag">· 我提的</span>' : '') +
          '<span class="rc-time">' + esc(fmtTime(r.created_at)) + '</span>' +
          '</div><div class="rc-tx">' + esc(r.content) + '</div></div>';
      });
    }

    el.body.innerHTML = h;

    var sortBox = el.body.querySelector('#rc-sort');
    if (sortBox) {
      sortBox.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-sort]');
        if (!b) return;
        state.sort = b.getAttribute('data-sort');
        renderBody();
      });
    }
    bindRetry();
  }

  function bindRetry() {
    var r = el.body.querySelector('#rc-retry');
    if (r) r.addEventListener('click', function () { loadSDK(true); });
  }

  function syncSubmit() {
    if (!el.submit) return;
    var off = !state.ready;
    el.submit.disabled = off || state.submitting;
    el.submit.textContent = state.submitting ? '提交中…' : '提交意见';
    el.submit.title = off ? '云服务未连接，暂时无法提交' : '';
  }

  function renderStat() {
    syncSubmit();
    if (!state.rows) return;
    var blocker = 0, major = 0;
    state.rows.forEach(function (r) {
      if (r.severity === 'blocker') blocker++;
      else if (r.severity === 'major') major++;
    });
    el.nAll.textContent = state.rows.length;
    el.nBlocker.textContent = blocker;
    el.nMajor.textContent = major;
    el.cnt.hidden = state.rows.length === 0;
    el.cnt.textContent = state.rows.length;
  }

  /* ---------------------------------------------------------------------
     7. SDK 加载与数据访问
     --------------------------------------------------------------------- */
  // 云服务按 Origin 精确校验：非登记域名既不读也不写，先讲清原因
  function originNotice() {
    if (location.protocol === 'file:') {
      return '本地文件方式打开时不启用评审面板，请从登记域名访问';
    }
    var o = location.origin || '';
    if (o && o !== CFG.endpoint) {
      return '当前域名 ' + o + ' 未登记在云服务中，评审面板仅在其登记域名下可用';
    }
    return '';
  }

  function loadSDK(force) {
    if (state.ready) {
      if (state.rows === null && !state.fetching) fetchRows();
      return;
    }
    if (state.loading) return;
    if (state.failed && !force) return;

    // 服务端按 Origin 精确校验，非登记域名不可能写入 —— 先给出明确原因，避免看起来像故障
    var mismatch = originNotice();
    if (mismatch) { onFail(mismatch); return; }

    // 页面上已存在 SDK 全局（例如已缓存或被宿主注入）时直接复用，不重复加载
    if (window.WorkBuddyCloud && window.WorkBuddyCloud.createWorkBuddyCloud) {
      state.failed = false;
      state.failMsg = '';
      initClient();
      return;
    }

    state.loading = true;
    state.failed = false;
    state.failMsg = '';
    if (state.rows === null) renderBody();

    var s = document.createElement('script');
    s.src = CFG.sdkUrl;
    s.async = true;
    s.onload = function () {
      if (!window.WorkBuddyCloud || !window.WorkBuddyCloud.createWorkBuddyCloud) {
        state.loading = false;
        onFail('SDK 未正确加载');
        return;
      }
      initClient();
    };
    s.onerror = function () {
      onFail('SDK 资源加载失败（可能是网络受限或离线）');
    };
    document.head.appendChild(s);
  }

  function initClient() {
    try {
      cloud = window.WorkBuddyCloud.createWorkBuddyCloud({
        endpoint: CFG.endpoint,
        oauthRelayBaseUrl: CFG.oauthRelayBaseUrl,
        publishableKey: CFG.publishableKey
      });
      state.ready = true;
      state.loading = false;
      state.failed = false;
      fetchRows();
    } catch (err) {
      onFail(err && err.message ? err.message : '初始化失败');
    }
  }

  function onFail(msg) {
    state.loading = false;
    state.failed = true;
    state.failMsg = msg;
    state.rows = null;
    renderBody();
    renderStat();
  }

  function fetchRows() {
    if (!state.ready || state.fetching) return;
    state.fetching = true;

    cloud.database
      .from(CFG.table)
      .select('id,author,section,severity,content,client_tag,created_at')
      .eq('doc_key', docKey)
      .order('created_at', { ascending: false })
      .limit(100)
      .then(function (res) {
        state.fetching = false;
        if (res && res.error) {
          onFail(describeErr(res.error));
          return;
        }
        state.rows = Array.isArray(res && res.data) ? res.data : [];
        state.failed = false;
        renderBody();
        renderStat();
      })
      .catch(function (err) {
        state.fetching = false;
        onFail(describeErr(err));
      });
  }

  function describeErr(err) {
    if (!err) return '未知错误';
    var code = err.code || '';
    if (code === '42P01') return '数据表不存在，请确认云服务初始化是否完成';
    if (code === '42501') return '权限不足，写入被行级安全策略拒绝';
    if (code === '23505') return '该记录已存在';
    if (err.message) return err.message;
    if (err.status === 401) return '会话凭据无效或被拒绝';
    return '请求失败';
  }

  function submit() {
    if (state.submitting) return;
    if (!state.ready) {
      toast('云服务未连接，暂时无法提交', true);
      return;
    }

    var author = el.author.value.trim();
    var section = el.section.value.trim();
    var content = el.content.value.trim();
    var selSev = el.sevBox.querySelector('.sel');
    var severity = selSev ? selSev.getAttribute('data-sev') : 'normal';

    if (!author) { toast('请填写昵称', true); el.author.focus(); return; }
    if (!content) { toast('请填写意见内容', true); el.content.focus(); return; }
    if (content.length > 1000) { toast('意见超过 1000 字，请精简', true); return; }

    state.submitting = true;
    syncSubmit();

    cloud.database
      .from(CFG.table)
      .insert({
        doc_key: docKey,
        section: section || null,
        severity: severity,
        author: author,
        content: content,
        client_tag: myTag
      })
      .select()
      .then(function (res) {
        state.submitting = false;
        syncSubmit();

        if (res && res.error) {
          toast('提交失败：' + describeErr(res.error), true);
          return;
        }
        var created = Array.isArray(res && res.data) ? res.data[0] : null;
        if (!created) {
          toast('提交未生效，可能被安全策略拒绝', true);
          return;
        }

        lsSet(LS_AUTHOR, author);
        el.content.value = '';
        el.len.textContent = '0 / 1000';
        el.len.className = 'rc-len';

        if (state.rows) state.rows.unshift(created);
        state.sort = 'new';
        renderBody();
        renderStat();
        toast('已提交，其他评审人刷新即可看到');
      })
      .catch(function (err) {
        state.submitting = false;
        syncSubmit();
        toast('提交失败：' + describeErr(err), true);
      });
  }

  /* ---------------------------------------------------------------------
     8. 交互
     --------------------------------------------------------------------- */
  function open() {
    if (state.open) return;
    state.open = true;
    el.root.classList.add('on');
    document.documentElement.style.overflow = 'hidden';
    if (!state.ready) loadSDK();
    else if (state.rows === null) fetchRows();
    setTimeout(function () { el.content.focus(); }, 320);
  }

  function close() {
    if (!state.open) return;
    state.open = false;
    el.root.classList.remove('on');
    document.documentElement.style.overflow = '';
  }

  function bind() {
    el.fab.addEventListener('click', open);
    el.mask.addEventListener('click', close);
    el.root.querySelector('#rc-close').addEventListener('click', close);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.open) close();
    });

    el.sevBox.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-sev]');
      if (!b) return;
      Array.prototype.forEach.call(el.sevBox.children, function (x) {
        x.className = '';
        x.style.background = '';
        x.style.borderColor = '';
      });
      b.className = 'sel';
      var s = SEV_MAP[b.getAttribute('data-sev')];
      b.style.background = hexA(s.tone, .16);
      b.style.borderColor = hexA(s.tone, .55);
    });

    el.content.addEventListener('input', function () {
      var n = el.content.value.length;
      el.len.textContent = n + ' / 1000';
      el.len.className = n > 1000 ? 'rc-len over' : 'rc-len';
    });

    el.form.addEventListener('submit', function (e) {
      e.preventDefault();
      submit();
    });
  }

  /* ---------------------------------------------------------------------
     9. 启动
     --------------------------------------------------------------------- */
  function start() {
    injectCSS();
    buildDOM();
    bind();

    // 空闲时预热：拿到条数显示在悬浮按钮上；失败则静默，不打扰阅读
    var warm = function () {
      if (!state.ready && !state.failed) loadSDK();
    };
    if ('requestIdleCallback' in window) {
      requestIdleCallback(warm, { timeout: 4000 });
    } else {
      setTimeout(warm, 2200);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
