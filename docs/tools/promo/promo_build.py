#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""微波消融平台 · 产品推广介绍视频构建脚本
用法: python3 promo_build.py stage1   # TTS + 字幕图/背景图
      python3 promo_build.py stage2   # 片段渲染 + 拼接 + BGM 混音
"""
import os, sys, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter

# 所有路径相对脚本自身解析，换机器 / 换目录后无需改代码
HERE   = os.path.dirname(os.path.abspath(__file__))
SITE   = os.path.dirname(os.path.dirname(HERE))   # docs/（站点根）：docs/tools/promo -> docs/tools -> docs
ROOT   = os.path.dirname(SITE)                    # 仓库根：docs/ -> .
WORK   = HERE
DSHOT  = ROOT + '/demo/shots'          # 现有干净截图(31-44)
NSHOT  = WORK + '/shots'               # 新截干净截图(p01-p16)
AUD    = WORK + '/audio'
FGD    = WORK + '/fg'
BGD    = WORK + '/bg'
SEG    = WORK + '/segs'
MEDIA  = SITE + '/media'               # 成片交付目录 docs/media/
FONT   = '/System/Library/Fonts/STHeiti Medium.ttc'
FIDX   = 1                              # Heiti SC Medium
EDGE_VOICE = 'zh-CN-XiaoxiaoNeural'       # 微软神经语音·晓晓(流畅自然)
EDGE_RATE  = '-5%'                        # 语速 -5%(实测≈3.7字/秒)
XF     = 0.28                           # 段间叠化时长(acrossfade/xfade)
FPS    = 30
FW, FH = 1814, 1080                     # 前景尺寸(保持1440:857比例, 高1080)
CW, CH = 1920, 1080                     # 成片画布
OX     = (CW - FW) // 2                 # 前景水平偏移 = 53

def sh(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, text=True, **kw)
    if r.returncode != 0:
        raise RuntimeError('FAILED: %s\n%s' % (' '.join(map(str, cmd)), r.stderr[-2500:]))
    return r

def probe_dur(path):
    r = sh(['ffprobe','-v','error','-show_entries','format=duration',
            '-of','default=noprint_wrappers=1:nk=1', path])
    return float(r.stdout.strip())

# ---------------------------------------------------------------- 分镜表
# kind: shot | open | end ;  img 为 shot 必填; text 为旁白(=字幕)
SB = [
 ('s00','open',  None, '让每一台设备，都处于可控状态。'),
 ('s01','shot',  DSHOT+'/33-dash-brand.jpg', '微波消融，正成为肿瘤微创治疗的主力。设备在增长，管理手段却没有跟上。'),
 ('s02','shot',  NSHOT+'/p01-home-a1.jpg',   '一个平台，汇聚二十八家机构、六十七台设备的运行全景。'),
 ('s03','shot',  DSHOT+'/32-shell-brand.jpg','从设备档案，到随访中心，十三个业务模块，一个入口管到底。'),
 ('s04','shot',  NSHOT+'/p02-devices-a2.jpg','每一台设备一份档案：运行状态、质控有效期、功率衰减，一目了然。'),
 ('s05','shot',  NSHOT+'/p03-device-a2.jpg', '功率遥测两秒一刷新，趋势异常即刻可见，把故障拦在发生之前。'),
 ('s06','shot',  NSHOT+'/p04-alerts-a2.jpg', '功率衰减、驻波比偏高、采集断链——分级预警，一键转工单。'),
 ('s07','shot',  NSHOT+'/p05-tickets-u4.jpg','告警自动生成工单，时限逐秒倒计时，超时自动升级，全程催办。'),
 ('s08','shot',  NSHOT+'/p06-ticket-drawer-u4.jpg','处置记录只追加、不修改，责任链条清晰可查。'),
 ('s09','shot',  NSHOT+'/p07-qc-u5.jpg',     '质控校准，是这个平台最有价值的一环。'),
 ('s10','shot',  NSHOT+'/p08-qc-wizard-u5.jpg','三步向导录入实测数据，现场实时给出判定。'),
 ('s11','shot',  NSHOT+'/p09-qc-report-u5.jpg','证据、路径、结论、权责，四层摊开——系统只给建议，签字权在人。'),
 ('s12','shot',  DSHOT+'/34-ai-queue.jpg',   'AI 辅助诊断，把待复核的病例排成队列。'),
 ('s13','shot',  DSHOT+'/35-ai-case.jpg',    '影像、序列、历史数据，一次调齐。'),
 ('s14','shot',  DSHOT+'/36-ai-reason.jpg',  '判定理由逐条可见，给出的永远是依据，不是黑盒。'),
 ('s15','shot',  DSHOT+'/37-ai-review.jpg',  '医师复核确认后才会生效——AI 给方案，不越界。'),
 ('s16','shot',  DSHOT+'/42-u2-home.jpg',    '同一个平台，医生看到的是自己的工作台。'),
 ('s17','shot',  NSHOT+'/p13-training-u6.jpg','设备要用起来，先要有人会用。培训与认证，一并做进平台。'),
 ('s18','shot',  NSHOT+'/p10-reports-a2.jpg','运营指标、服务收益，按周按月，算得清清楚楚。'),
 ('s19','shot',  NSHOT+'/p11-accounts-a1.jpg','十一种岗位角色，权限到菜单、到数据域。'),
 ('s20','shot',  NSHOT+'/p12-audit-a1.jpg',  '高危操作全程留痕，经得起合规检查。'),
 ('s21','shot',  NSHOT+'/p15-offline-a1.jpg','院内网部署、离线可用，安全合规不设例外。'),
 ('s22','shot',  DSHOT+'/41-dash-ai.jpg',    '从数据可信，到运维闭环，再到临床智能——一步一个脚印。'),
 ('s23','end',   None, None),
]

# ---------------------------------------------------------------- 字体工具
_font_cache = {}
def font(size):
    if size not in _font_cache:
        _font_cache[size] = ImageFont.truetype(FONT, size, index=FIDX)
    return _font_cache[size]

def wrap_text(draw, text, fnt, maxw, max_lines=2):
    lines, cur = [], ''
    for ch in text:
        if draw.textlength(cur + ch, font=fnt) <= maxw:
            cur += ch
        else:
            lines.append(cur); cur = ch
            if len(lines) == max_lines:
                while draw.textlength(cur, font=fnt) > maxw and len(cur) > 1:
                    cur = cur[:-1]
                return lines[:-1] + [cur[:-1] + '…'] if len(cur) > 1 else lines
    lines.append(cur)
    return lines

def center_line(draw, cx, y, text, fnt, fill, stroke=0, stroke_fill=(0,0,0)):
    w = draw.textlength(text, font=fnt)
    draw.text((cx - w/2, y), text, font=fnt, fill=fill,
              stroke_width=stroke, stroke_fill=stroke_fill)

# ---------------------------------------------------------------- 标题卡
def gradient_bg(w, h, top, bot):
    g = Image.new('RGB', (1, h))
    for y in range(h):
        t = y / (h - 1)
        g.putpixel((0, y), tuple(int(top[i] + (bot[i]-top[i]) * t) for i in range(3)))
    return g.resize((w, h))

def make_title_card(kind):
    img = gradient_bg(CW, CH, (8,21,39), (16,48,82)).convert('RGBA')
    d = ImageDraw.Draw(img)
    # 装饰: 右侧淡圆环
    for r, a in ((330, 26), (250, 18)):
        d.ellipse([CW-560-r, 540-r, CW-560+r, 540+r], outline=(90,170,240,a), width=2)
    f_small, f_big, f_sub = font(24), font(60), font(34)
    cx = CW // 2
    tag = 'MW FULL-LIFECYCLE MANAGEMENT PLATFORM'
    spaced = '  '.join(tag)
    center_line(d, cx, 330, spaced, f_small, (120,160,205))
    d.line([cx-70, 382, cx+70, 382], fill=(90,170,240,160), width=2)
    center_line(d, cx, 420, 'AI 精确微波消融仪全周期管理平台', f_big, (240,247,255))
    center_line(d, cx, 510, '让每一台设备，都处于可控状态', f_sub, (168,200,235))
    if kind == 'end':
        center_line(d, cx, 830, '在线体验  ·  microwave-ablation-prd.app.workbuddy.host',
                    font(26), (110,150,195))
        center_line(d, cx, 884, '界面与数据为演示环境虚构样例', font(20), (90,120,160))
    out = 'title_open.png' if kind=='open' else 'title_end.png'
    img.convert('RGB').save(WORK + '/' + out, quality=95)
    return out

# ---------------------------------------------------------------- 字幕图 & 背景图
def make_fg_bg(sid, kind, img_path, sub_text):
    """返回 (fg_path, bg_path, fullbleed) — fullbleed=True 表示图已满屏, 无需分层"""
    src = make_title_card(kind) if kind in ('open','end') else img_path
    im = Image.open(src).convert('RGB')
    if kind in ('open','end'):
        fg = im.resize((CW, CH), Image.LANCZOS)
        bg = fg.filter(ImageFilter.GaussianBlur(20))
        bg = ImageEnhance.Brightness(bg).enhance(0.55)
        fg_p, bg_p = f'fg/{sid}.jpg', f'bg/{sid}.jpg'
        fg.save(WORK+'/'+fg_p, quality=95); bg.save(WORK+'/'+bg_p, quality=92)
        return fg_p, bg_p, True
    fg = im.resize((FW, FH), Image.LANCZOS)
    if sub_text:
        overlay = Image.new('RGBA', (FW, FH), (0,0,0,0))
        od = ImageDraw.Draw(overlay)
        bar_h = 96
        od.rectangle([0, FH-bar_h, FW, FH], fill=(8,15,26,172))
        fnt = font(41)
        lines = wrap_text(od, sub_text, fnt, FW-240, 2)
        lh = 52
        total = lh * len(lines)
        y0 = FH - bar_h + (bar_h - total)//2
        for i, ln in enumerate(lines):
            center_line(od, FW//2, y0 + i*lh, ln, fnt, (255,255,255,244),
                        stroke=2, stroke_fill=(0,0,0,210))
        fg = Image.alpha_composite(fg.convert('RGBA'), overlay).convert('RGB')
    # 背景: cover 1920x1080 + 模糊压暗
    s = max(CW/im.width, CH/im.height)
    bw, bh = round(im.width*s), round(im.height*s)
    bg = im.resize((bw, bh), Image.LANCZOS)
    left, top = (bw-CW)//2, (bh-CH)//2
    bg = bg.crop((left, top, left+CW, top+CH))
    bg = bg.filter(ImageFilter.GaussianBlur(18))
    bg = ImageEnhance.Brightness(bg).enhance(0.60)
    bg = ImageEnhance.Contrast(bg).enhance(1.05)
    fg_p, bg_p = f'fg/{sid}.jpg', f'bg/{sid}.jpg'
    fg.save(WORK+'/'+fg_p, quality=95); bg.save(WORK+'/'+bg_p, quality=92)
    return fg_p, bg_p, False

# ---------------------------------------------------------------- stage1
import asyncio
import edge_tts

async def _tts_one(text, out_mp3, sem):
    async with sem:
        for attempt in range(3):
            try:
                c = edge_tts.Communicate(text, voice=EDGE_VOICE, rate=EDGE_RATE)
                await c.save(out_mp3)
                return True
            except Exception as e:
                print('  tts retry', out_mp3.split('/')[-1], type(e).__name__)
                await asyncio.sleep(1.5)
        return False

def tts_all(jobs):
    sem = asyncio.Semaphore(4)
    async def main():
        return await asyncio.gather(
            *[_tts_one(t, f'{AUD}/{sid}.mp3', sem) for sid, t in jobs])
    return asyncio.run(main())

def stage1():
    for p in (AUD, FGD, BGD, SEG):
        os.makedirs(p, exist_ok=True)
    meta = []
    voice_jobs = [(sid, text) for sid, kind, img, text in SB
                  if kind != 'end']
    for sid, kind, img, text in SB:
        if kind != 'end':
            with open(AUD + f'/{sid}.txt', 'w') as f: f.write(text)
    oks = tts_all(voice_jobs)
    if not all(oks):
        raise RuntimeError('edge-tts 合成失败: %d 句' % oks.count(False))
    for sid, kind, img, text in SB:
        if kind == 'end':
            fg, bg, full = make_fg_bg(sid, kind, None, None)
            meta.append(dict(id=sid, kind=kind, fg=fg, bg=bg, full=full,
                             dur=5.0, vd=0.0))
            print(sid, 'end card 5.0s'); continue
        vd = probe_dur(AUD + f'/{sid}.mp3')
        d = max(vd + 0.45, 3.2) if kind == 'shot' else vd + 0.35
        fg, bg, full = make_fg_bg(sid, kind, img, text)
        meta.append(dict(id=sid, kind=kind, fg=fg, bg=bg, full=full,
                         dur=round(d,3), vd=round(vd,3)))
        print(f'{sid} voice={vd:.2f}s dur={d:.2f}s')
    import json
    with open(WORK+'/meta.json','w') as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)
    print('TOTAL %.1fs' % sum(m['dur'] for m in meta))

# ---------------------------------------------------------------- stage2
def _asset(p):
    """meta.json 存相对 WORK 的路径；兼容历史留下的绝对路径。"""
    return p if os.path.isabs(p) else WORK + '/' + p

def render_seg(m):
    sid, d = m['id'], m['dur']
    out = SEG + f'/{sid}.mp4'
    frames = max(round(d*FPS), 60)
    # 音频: 段内短淡入/淡出, 消除句首句尾的硬切与爆音; 尾部留 0.45s 静音供段间叠化
    af = 'aresample=44100,apad'
    vd = m.get('vd', 0)
    if vd > 0:
        af += (f",afade=t=in:st=0:d=0.10,"
               f"afade=t=out:st={max(vd-0.25,0.2):.2f}:d=0.22")
    if m['full']:
        fc = (f"[0:v]zoompan=z='min(1+0.00025*on,1.03)':d={frames}:s={CW}x{CH}:fps={FPS},"
              f"format=yuv420p[vo]")
        cmd = ['ffmpeg','-y','-loop','1','-i',_asset(m['fg']),
               '-f','lavfi','-t',str(d),'-i','anullsrc=r=44100:cl=stereo',
               '-filter_complex',fc,'-map','[vo]','-map','1:a',
               '-af',af,'-t',str(d),'-r',str(FPS),
               '-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p',
               '-c:a','aac','-b:a','160k','-movflags','+faststart', out]
    else:
        z = ('min(1+0.00045*on,1.045)' if int(sid[1:]) % 2 == 1
             else 'max(1.045-0.00045*on,1)')
        fc = (f"[1:v]zoompan=z='{z}':d={frames}:s={FW}x{FH}:fps={FPS}[zf];"
              f"[0:v][zf]overlay={OX}:0,format=yuv420p[vo]")
        mpath = AUD + f'/{sid}.mp3'
        cmd = ['ffmpeg','-y','-loop','1','-i',_asset(m['bg']),'-loop','1','-i',_asset(m['fg']),
               '-i',mpath,'-filter_complex',fc,'-map','[vo]','-map','2:a',
               '-af',af,'-t',str(d),'-r',str(FPS),
               '-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p',
               '-c:a','aac','-b:a','160k','-movflags','+faststart', out]
    sh(cmd)
    print(sid, 'rendered', round(probe_dur(out),2), 's')

def stage2():
    import json
    os.makedirs(MEDIA, exist_ok=True)
    meta = json.load(open(WORK+'/meta.json'))
    for m in meta:
        render_seg(m)
    n = len(meta)
    inputs = []
    for m in meta:
        inputs += ['-i', SEG + '/' + m['id'] + '.mp4']
    fg = ['[0:v]fade=t=in:d=0.5[v0];', '[0:a]anull[a0];']
    pv, pa = 'v0', 'a0'
    for i in range(1, n):
        off = sum(x['dur'] for x in meta[:i]) - XF * i
        fg.append(f"[{pv}][{i}:v]xfade=transition=fade:duration={XF}:offset={off:.3f}[v{i}];")
        fg.append(f"[{pa}][{i}:a]acrossfade=d={XF}:c1=tri:c2=tri[a{i}];")
        pv, pa = f'v{i}', f'a{i}'
    fg.append(f'[v{n-1}]fade=t=out:st={sum(x["dur"] for x in meta)-XF*(n-1)-0.7:.2f}:d=0.7,'
              f'scale=out_range=tv[vout];')
    fg.append(f'[a{n-1}]aformat=channel_layouts=stereo[aout]')
    final = MEDIA + '/产品推广.mp4'
    sh(['ffmpeg','-y'] + inputs +
       ['-filter_complex', ''.join(fg),
        '-map','[vout]','-map','[aout]',
        '-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-r',str(FPS),
        '-c:a','aac','-b:a','192k','-movflags','+faststart', final])
    print('FINAL', final, round(probe_dur(final),2), 's')

if __name__ == '__main__':
    which = sys.argv[1] if len(sys.argv) > 1 else 'stage1'
    {'stage1': stage1, 'stage2': stage2}[which]()
