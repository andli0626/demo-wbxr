#!/usr/bin/env node
/* demo v2.0 运行时验收脚本（零依赖 · Node + Chrome CDP）
 * 用法：node demo/test/verify.js [chrome调试端口] [服务端口]
 * 前置：python3 -m http.server <服务端口> --directory demo  已在后台运行
 */
const PORT = process.argv[3] || '8765';
const CDP = process.argv[2] || '9333';
const URL = `http://127.0.0.1:${PORT}/index.html`;

function connect(wsUrl){
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let id = 0; const pending = new Map();
    const exceptions = []; const errLogs = [];
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && pending.has(m.id)) {
        const p = pending.get(m.id); pending.delete(m.id);
        m.error ? p.rej(new Error(m.error.message)) : p.res(m.result);
      } else if (m.method === 'Runtime.exceptionThrown') {
        exceptions.push(m.params.exceptionDetails);
      } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
        errLogs.push(m.params.args.map(a => a.value || a.description).join(' '));
      } else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
        errLogs.push(m.params.entry.text);
      }
    };
    ws.onopen = () => resolve({
      send: (method, params = {}) => new Promise((res, rej) => {
        const i = ++id; pending.set(i, { res, rej });
        ws.send(JSON.stringify({ id: i, method, params }));
      }),
      exceptions, errLogs,
      close: () => ws.close()
    });
    ws.onerror = reject;
  });
}

async function evalJS(client, expr){
  const r = await client.send('Runtime.evaluate', {
    expression: expr, awaitPromise: true, returnByValue: true
  });
  if (r.exceptionDetails) throw new Error('eval 异常: ' + JSON.stringify(r.exceptionDetails));
  return r.result.value;
}

const CHECK = `(async () => {
  const words = ['演示','demo','示例','占位','演练','快照','PRD','§'];
  const txt = document.body.innerText || '';
  const banned = words.filter(w => txt.indexOf(w) >= 0);
  const routes = ['screening','model','plan','inspect','repair','achieve','deploy'];
  const pages = {};
  routes.forEach(r => { S.route = {name:r}; render(); const h = document.querySelector('#view h2'); pages[r] = { head: h ? h.textContent : null, cards: document.querySelectorAll('#view .card').length }; });
  S.route = {name:'dashboard'}; render();
  const loop = document.querySelectorAll('.dash .fl-i').length;
  const roleCheck = {};
  Object.keys(ROLES).forEach(k => {
    S.user = k; S.route = {name:'home'}; render();
    const expect = NAV.reduce((a,g) => a + g.items.filter(it => ROLES[k].perms.includes(it[2])).length, 0);
    roleCheck[k] = { dom: document.querySelectorAll('.side-nav .nav-i').length, expect };
  });
  const ext = performance.getEntriesByType('resource').filter(r => !/^(http:\\/\\/127\\.0\\.0\\.1|data:|blob:)/.test(r.name)).map(r => r.name);
  const secCheck = {};
  const newRoutes = ['screening','model','plan','inspect','repair','achieve','deploy'];
  for (const k of Object.keys(ROLES)) {
    S.user = k;
    for (const r of newRoutes) {
      S.route = {name:'home'}; render();
      location.hash = '#/' + r;
      await new Promise(res => setTimeout(res, 25));
      const allowed = ROLES[k].perms.includes(ROUTE_PERM[r]);
      const actual = S.route.name === r;
      if (allowed !== actual) secCheck[k + ':' + r] = { allowed, actual };
    }
  }
  S.user = 'A2'; S.route = {name:'home'}; render();
  return { title: document.title, banned, pages, loop, roleCheck, extReq: ext, secCheck,
           hasTour: (function(){ try{ S.tour={i:0}; render(); var t=!!document.querySelector('.tour'); S.tour=null; render(); return t; }catch(e){ return 'err:'+e.message; } })(),
           persist: (function(){ try{ if(typeof savePersist==='function') savePersist(); return !!localStorage.getItem('mwa-demo-v2'); }catch(e){ return 'err:'+e.message; } })() };
})()`;

async function main(){
  const list = await (await fetch(`http://127.0.0.1:${CDP}/json/list`)).json();
  const page = list.find(t => t.type === 'page') || list[0];
  const client = await connect(page.webSocketDebuggerUrl);
  await client.send('Page.enable');
  await client.send('Runtime.enable');
  await client.send('Log.enable');

  await client.send('Page.navigate', { url: URL });
  await new Promise(r => setTimeout(r, 1200));
  const login = await evalJS(client, `(() => ({ hasLogin: !!document.querySelector('.lg-card'), title: document.title, tS: typeof S, tROLES: typeof ROLES, tNAV: typeof NAV }))()`);

  await client.send('Page.navigate', { url: URL + '?role=A2' });
  await new Promise(r => setTimeout(r, 1500));
  let report = null, checkErr = null;
  try { report = await evalJS(client, CHECK); } catch (e) { checkErr = String(e.message || e); }

  let interact = null;
  try { interact = await evalJS(client, `(() => {
    const r = {};
    S.user = 'A2';
    S.inspTab = 'safety'; S.inspChecked = {}; S.route = {name:'inspect'}; render();
    ['外观环境','安全联锁','开机自检','功能性能','记录放行'].forEach(function(k){ S.inspChecked[k] = true; });
    render();
    r.safetyAll = Array.prototype.map.call(document.querySelectorAll('#view .tag'), function(t){ return t.textContent; }).join('|');
    S.inspTab = 'power'; S.calVals = {30:29.4, 45:44.1, 60:58.6}; render();
    r.calOk = (document.getElementById('calVerdict')||{}).textContent;
    S.calVals = {30:29.4, 45:44.1, 60:66}; render();
    r.calBad = (document.getElementById('calVerdict')||{}).textContent;
    S.calVals = {30:29.4, 45:'', 60:58.6}; render();
    r.calMiss = (document.getElementById('calVerdict')||{}).textContent;
    S.inspTab = 'cooling'; S.route = {name:'inspect'}; render();
    r.cooling = !!document.querySelector('#view');
    return r;
  })()`); } catch (e) { interact = String(e.message || e); }

  await client.send('Page.reload', { ignoreCache: true });
  await new Promise(r => setTimeout(r, 1500));
  let afterReload = null;
  try { afterReload = await evalJS(client, `(() => ({ user: S.user, persist: !!localStorage.getItem('mwa-demo-v2'), auditTop: (S.audit[0]||{}).a }))()`); } catch (e) { afterReload = String(e.message || e); }

  console.log(JSON.stringify({
    url: URL,
    login,
    checkErr,
    exceptions: client.exceptions.map(e => (e.exception && (e.exception.description || e.exception.value)) || e.text),
    errLogs: client.errLogs,
    afterReload,
    interact,
    ...(report || {})
  }, null, 2));
  client.close();
  process.exit(0);
}
main().catch(e => { console.error('FAIL', e); process.exit(1); });
