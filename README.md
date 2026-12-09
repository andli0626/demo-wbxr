# AI 精确微波消融仪全周期管理平台 · 需求交付物

产品需求分析阶段的完整交付物集合：**一份 PRD、一套可点开的演示系统、一页汇报型概览、一篇编写过程说明、一支推广片，外加一个能收评审意见的云数据表**。全部代码手写 HTML/CSS/原生 JS，无框架、无构建、无 npm 依赖 —— 双击 `docs/index.html` 即可离线浏览。

| 项目 | 内容 |
| --- | --- |
| 阶段 | 需求分析（PRD v1.6 母本已升级 v1.7 / demo v2.0，待评审） |
| 交付形态 | 静态站点（可离线）+ 1 张云数据库表 |
| 页面规模 | 4 个页面 + 1 套可交互演示（demo v2.0：21 页 / 26 权限点 / 306 KB） |
| 构建步骤 | 无。站点根为 `docs/`，入口 `docs/index.html` |
| 分支 | `main`（Gitee 主仓 + GitHub Pages 镜像） |

![运营指挥大屏](demo/shots/41-dash-ai.jpg)

## 在线预览

| 入口 | 地址 | 说明 |
| --- | --- | --- |
| 分享链接 | https://microwave-ablation-prd.app.workbuddy.host/?sharecode=DHCR6JG5YK | 国内节点，评审面板可用，优先用这个 |
| GitHub Pages | https://andli0626.github.io/demo-wbxr/ | 跨境线路，大页面（概览页 1 MB）加载慢，且评审面板会被 Origin 校验拒绝 |

两处内容一致（同一份静态文件）。分享链接走应用托管，带 `sharecode` 免登录；根路径直接访问会返回 403，属预期行为。

## 交付物一览

| 交付物 | 文件 | 规模 | 说明 |
| --- | --- | --- | --- |
| 产品需求文档 | `docs/prd.html` | 8,852 行 / 345 KB | v1.6 渲染产物（Markdown 母本已升级 v1.7，见文档索引）；业务背景与目标、角色与权限矩阵、11 类演示身份、设备全生命周期闭环、告警与工单、质控与校准、AI 辅助诊断、报表指标、审计合规；44 张界面截图按需加载 |
| 可交互演示系统 | `demo/index.html` | 4,347 行 / 306 KB | **v2.0**：七步闭环 + 12 项技能演示；登录与角色切换、指挥大屏、筛查档案、AI 初筛/复核、CT 建模、治疗方案、设备档案、告警/工单、安全校准、故障定位、报表、审计、离线自检、localStorage 持久化 |
| 平台能力概览 | `docs/overview.html` | 893 行 / 1.0 MB | 汇报型单页：定位、能力图谱、六步业务闭环、数据与集成架构、价值指标；ECharts/ZRender 内联，单文件可离线 |
| PRD 编写过程说明 | `docs/prd-process.html` | 2,102 行 / 88 KB | 需求来源、采集与验证方法、文档结构与取舍依据、评审迭代记录 |
| 门户导航 | `docs/index.html` | 323 行 / 16 KB | 站点入口，五张卡片通往上述页面与 `doc/` 文档中心 |
| 评审意见面板 | `docs/assets/review.js` | 670 行 / 29 KB | 四页共用的云服务抽屉，自注入样式，`data-doc` 区分文档 |
| 产品推广片 | `docs/media/产品推广.mp4` | 140.9 s / 14.6 MB | 1080p30，24 个镜头，中文旁白 + 烧录字幕 |
| 演示录屏原片 | `docs/media/演示视频.mp4` | 31.8 s / 5.7 MB | 3734×1624 屏幕录制，无剪辑无配音，供二次剪辑用 |
| 汇报材料 | `docs/media/2027医疗器械技能大赛汇报V1.0.17.pptx` | 工作稿 | 未纳入版本管理的本地工作稿，仅在本机存在 |
| 文档源文件 | `docs/doc/` | 8 项 / 5,943 行 | PRD 母本 + 竞赛新功能 PRD + 改造计划/验收报告 + 三篇工程说明 + 在线地址快捷方式，`01–08` 编号，见[文档索引](#文档索引) |

## 目录规范

`docs/` 是站点根，四个页面、共享资源、媒体、生成工程与文档全部收在里面；仓库根只留 README 与 Git/WorkBuddy 配置。唯一的例外是 `demo/`——它仍通过 `../demo/` 被页面引用。

| 层 | 目录 | 放什么 | 路径要点 |
| --- | --- | --- | --- |
| 站点根 | `docs/` | 四个页面 HTML + `assets/review.js` | 部署时把 `docs/` 作为站点根，入口 `index.html` |
| 交付资产 | `docs/media/` | 视频成片、录屏原片、汇报 PPT | 与页面同在 docs 内，单目录可整体分发 |
| 工程工具 | `docs/tools/` | 推广片生成脚本与中间产物 | 由 `__file__` 上溯得到 `docs/` 与仓库根 |
| 文档 | `docs/doc/` | 7 份文档源 + 访问 shortcut，`01–08` 编号 | 与页面分目录，按编号归档 |
| 演示系统 | `demo/` | 可交互演示与 44 张截图 | 页面用 `../demo/shots/` 引用截图 |

## 目录结构

`docs/` 根只放**可访问的站点页面与共享资源**（页面 / assets / media / tools），所有**文档源**统一收进 `doc/`，按 `01–08` 编号；`demo/` 作为演示交付物留在仓库根。

```
.
├── README.md               本文件
├── demo/                   可交互演示系统（唯一留在仓库根的交付物）
│   ├── index.html          4,347 行 / 306 KB，纯前端（v2.0）
│   ├── shots/              界面截图 44 张（docs/prd.html 以 ../demo/shots/ 引用）
│   └── test/verify.js      运行时验收脚本（Node + Chrome CDP，零依赖）
├── docs/                   ★ 站点根
│   ├── index.html          门户导航页（站点入口，5 张卡片）
│   ├── prd.html            PRD 全文（8,852 行，44 张截图走 ../demo/shots/）
│   ├── overview.html       平台能力概览（单文件内联 ECharts，1.0 MB）
│   ├── prd-process.html    PRD 编写过程说明
│   ├── assets/
│   │   └── review.js       评审意见面板（云服务，四页共用）
│   ├── doc/                ★ 文档中心：7 份文档源 + 1 个快捷方式（01–08 编号）
│   │   ├── 01-PRD-AI精确微波消融仪全周期管理平台.md       PRD 母本（v1.7，21 章）
│   │   ├── 02-PRD-2027医疗器械技能大赛-新功能产品规格文档.md  竞赛新功能规格（14 章）
│   │   ├── 03-demo升级改造详细计划.md          改造计划（WBS + 4 阶段 + 风险）
│   │   ├── 04-demo升级改造验收报告.md          验收报告（静态 + 运行时 + 交互 14 项）
│   │   ├── 05-云服务接入与部署计费说明.md      改动清单 + 部署流程 + 计费口径
│   │   ├── 06-代码实现过程与聊天交互说明.md    代码演进、运行时内核、踩坑与实测
│   │   ├── 07-产品推广介绍视频-制作说明.md     推广片三轮迭代记录与构建管线
│   │   └── 08-在线地址.webloc                  macOS 快捷方式（指向 WorkBuddy 空间页）
│   ├── media/
│   │   ├── 产品推广.mp4    推广片成片
│   │   ├── 演示视频.mp4    演示录屏原片
│   │   └── 2027医疗器械技能大赛汇报V1.0.17.pptx   汇报工作稿（仅本机，被全局 ignore 忽略）
│   ├── tools/
│   │   └── promo/          推广片工程（约 42 MB，路径相对脚本自身解析）
│   │       ├── promo_build.py  stage1（TTS+字幕/背景图）→ stage2（渲染+串联）
│   │       ├── meta.json       24 段镜头清单（时长、素材相对路径）
│   │       ├── concat.txt      v1 遗留的拼接清单（相对路径）
│   │       ├── audio/          s00–s23 旁白 mp3 + 对应文案 txt
│   │       ├── shots/          p01–p16 为本片补拍的干净截图
│   │       ├── fg/ bg/ segs/   前景合成图、模糊背景、分段 mp4
│   │       └── title_open.png title_end.png  片头/片尾卡
│   └── .nojekyll           让 GitHub Pages 跳过 Jekyll（⚠ 被全局 ignore 忽略，需 -f 才能入库）
├── .nojekyll               仓库根版本（兼容从根托管的旧配置）
└── .gitignore              忽略 .DS_Store / 日志 / .workbuddy / *.genie 等
```

> 文档源已统一为 Markdown 单源；早期 3 份同名 `.html` 阅读版（PRD-2027、改造计划、验收报告）已删除，需要时由 `.md` 重新渲染。

## 快速开始

```bash
git clone https://gitee.com/devbigapp/mwa-platform.git
cd mwa-platform
python3 -m http.server 8000      # 访问 http://localhost:8000/docs/
```

也可以直接双击 `docs/index.html`（`file://`）阅读正文。唯一差别：评审面板在 `file://` 和 `localhost` 下会被服务端按 Origin 拒绝，正文不受影响。

> 只想要 PRD 单文件时注意：`docs/prd.html` 的 44 张截图以 `../demo/shots/` 引用，单独拷走这一个文件会掉图；分发时至少要把 `docs/` 与 `demo/shots/` 一起带上。

## 页面内容要点

- **零依赖单文件**。PRD §8 把「离线优先」写成硬约束（现场演示无网络、院内隔离网），因此没有 CDN、没有 npm、没有运行时下载；样式、脚本、图表库全部内联。
- **hash 路由**。用 `#/name/arg` 而非 History API —— 后者在 `file://` 下被安全策略挡住。
- **单状态树**。`S = seedState()` 一次构造，之后所有交互都是「改 S → `render()`」，全站没有双向绑定，也没有 DOM 反读状态。
- **事件委托**。没有一处内联 `onclick`，全部在 document 上按 `data-act` 分发，实测 75 类动作。
- **界面即需求**。PRD 写入的功能，界面上要么有入口，要么显式标注「阶段 N 交付」。
- **权限即渲染**。11 类角色 × 20 项菜单 × 26 个权限点（v2.0），无权限的入口直接不渲染，而不是渲染后报错；渲染层与动作层双重校验。
- **AI 判定可解释**。AI 辅助诊断不提供自由对话，而是「测量证据 → 判定链（逐条命中/跳过原因）→ 参数建议 → 医师复核」四层结构，采纳/改参/驳回都强制写理由（≥4 字）并落审计。
- **去演示化**。对外界面已移除水印、章节编号与「演示/模拟」字样，模型卡以「注册申报受理中 / 临床验证阶段」替代虚构证号。

更细的运行时拆解、20 条真实指令如何长成这套代码、11 轮实测抓出的 14 项缺陷，见 [`docs/doc/06-代码实现过程与聊天交互说明.md`](docs/doc/06-代码实现过程与聊天交互说明.md)。

## 产品推广视频

| 指标 | 值 |
| --- | --- |
| 时长 | 140.87 s（约 2 分 21 秒） |
| 画面 | 1920×1080 @ 30 fps，H.264，yuv420p limited range |
| 音频 | AAC-LC 44.1 kHz 立体声 192 kbps，峰值 −5.7 dB，无削波 |
| 体积 | 14.6 MB（码率约 832 kbps） |
| 结构 | 片头卡 ×1 + 界面镜头 ×22 + 片尾卡 ×1，段间 0.28 s 音视频交叉淡化 |
| 旁白 | 微软神经语音 `zh-CN-XiaoxiaoNeural`（晓晓），语速 −5%，底部烧录字幕 |

素材取自 `demo/shots/` 中「去演示化」后的 14 张干净图，另用无头 Chrome（CDP）按 `?role=<角色>&still=1#/路由` 免登录重截 16 张交互态（`docs/tools/promo/shots/p01–p16`）；原 `01–30` 号旧图因带水印与「演示动线」字样，不用于对外物料。

重新构建（需要 `ffmpeg`、`Pillow`、`edge-tts`，且本机装有 STHeiti 字体）：

```bash
cd docs/tools/promo
python3 promo_build.py stage1   # 并发生成 24 条旁白 + 字幕图/背景图 + meta.json
python3 promo_build.py stage2   # 逐段渲染（Ken Burns）→ 叠化串联 → ../../media/产品推广.mp4
```

脚本的 `SITE` / `ROOT` / `WORK` 均由 `__file__` 上溯解析（分别指向 `docs/`、仓库根、`docs/tools/promo/`），`meta.json` 与 `concat.txt` 存相对脚本目录的路径，整仓移动后无需改代码；`FONT` 仍是 macOS 系统字体路径，换平台需另行指定。可调参数在脚本头部：`EDGE_VOICE`（音色）、`EDGE_RATE`（语速，调到 `0%` 约可缩至 125–135 s）、`XF`（叠化时长）。三轮迭代的根因与校验方法见 [`docs/doc/07-产品推广介绍视频-制作说明.md`](docs/doc/07-产品推广介绍视频-制作说明.md)。

## 评审意见（云服务）

门户页、`docs/prd.html`、`docs/overview.html`、`docs/prd-process.html` 右下角都有「评审意见」入口。一次评审的留言应当共享，所以这里不做登录：任何人可提交，所有人可读。

**数据模型**（表 `review_comments`）

| 列 | 类型 | 说明 |
| --- | --- | --- |
| `id` | bigint identity | 主键 |
| `doc_key` | text | 文档标识：`portal` / `prd` / `overview` / `prd-process` / `demo` |
| `section` | text | 章节或位置，自由文本，≤80 字 |
| `severity` | text | `blocker` / `major` / `normal` / `minor` |
| `author` | text | 昵称，≤40 字 |
| `content` | text | 意见正文，1–1000 字 |
| `client_tag` | text | 浏览器本地标识，仅用于标出「我提的」，不是安全边界 |
| `created_at` | timestamptz | 默认 `now()` |

**访问控制**（RLS 已启用，两条策略）

- `rc_read_all`：`anon` / `authenticated` 可读全部（评审需要互相看到意见）。
- `rc_insert_any`：`anon` / `authenticated` 可插入，`WITH CHECK` 校验字段长度、`severity` 枚举与 `doc_key` 白名单。
- 没有 update / delete 策略 —— 意见只追加不修改，保留评审留痕。

**实现要点**（`docs/assets/review.js`）

- SDK 走 CDN（`@tencent-ai/workbuddy-cloud-sdk@dev`），**懒加载**：页面空闲或首次打开面板时才拉取，正文渲染不被阻塞。
- 客户端只持有 `publicConfig` 中的公开值（`endpoint` / `publishableKey` / `oauthRelayBaseUrl`），服务端按 Origin 精确校验。
- 断网或 CDN 不可达时：面板显示明确错误与「重试连接」，提交按钮置灰，正文照常阅读 —— 不静默失败，也不静默降级成本地存储。
- 样式自注入且仅作用于 `#rc-root` 子树，不污染宿主文档；打印时自动隐藏。

## 文档索引

| 文档 | 行数 | 读它来解决什么 |
| --- | --- | --- |
| [`docs/doc/01-PRD-AI精确微波消融仪全周期管理平台.md`](docs/doc/01-PRD-AI精确微波消融仪全周期管理平台.md) | 3,124 | PRD 母本（v1.7）；21 章，含 §9.12 v2.0 升级；17 项待确认假设与 24 项开放问题 |
| [`docs/doc/02-PRD-2027医疗器械技能大赛-新功能产品规格文档.md`](docs/doc/02-PRD-2027医疗器械技能大赛-新功能产品规格文档.md) | 581 | 基于汇报 PPT V1.0.17 提炼的新功能规格（筛查→诊断→治疗→管理→运维），14 章草案待确认 |
| [`docs/doc/03-demo升级改造详细计划.md`](docs/doc/03-demo升级改造详细计划.md) | 311 | demo v2.0 改造计划：差距、WBS、4 阶段、风险与决策点 |
| [`docs/doc/04-demo升级改造验收报告.md`](docs/doc/04-demo升级改造验收报告.md) | 119 | demo v2.0 验收报告：静态 + 运行时 + 交互 14 项全绿 |
| [`docs/doc/05-云服务接入与部署计费说明.md`](docs/doc/05-云服务接入与部署计费说明.md) | 537 | 云服务改了什么、表结构与策略、部署全流程、计费口径（applicationId `wbapp_2dLBBt2nFYl8XrVz1hpuFv`） |
| [`docs/doc/06-代码实现过程与聊天交互说明.md`](docs/doc/06-代码实现过程与聊天交互说明.md) | 1,172 | 演示系统怎么长出来的、运行时内核、五问判定链、踩坑清单、实测数字，含 §12 v2.0 升级 |
| [`docs/doc/07-产品推广介绍视频-制作说明.md`](docs/doc/07-产品推广介绍视频-制作说明.md) | 99 | 推广片三轮迭代（换 TTS、去 BGM、加叠化）、构建管线、六项校验方法 |
| `docs/doc/08-在线地址.webloc` | — | macOS 快捷方式，指向 WorkBuddy 空间分享页 |

## 部署说明

仓库本身即静态站点，**无需构建**。站点根是 `docs/`，入口 `docs/index.html`；部署时把 `docs/` 目录（而非仓库根）设为站点根，可部署到任意静态托管（Nginx / OSS / GitHub Pages / 应用托管）。

- **GitHub Pages**：把发布源设为 `/docs`，`docs/.nojekyll` 用于跳过 Jekyll（否则下划线开头的资源会被忽略）。仓库根的 `.nojekyll` 仅为兼容旧配置而保留。⚠ 本机全局 `~/.gitignore_global` 有一条 `docs` 规则，`docs/` 下**新增**文件默认不会入库（已跟踪文件不受影响）；`docs/.nojekyll` 需 `git add -f` 强制添加，否则新克隆的仓库没有这个标记。
- **链接变更**：页面从根移到 `docs/` 后，原先的 `/prd.html`、`/overview.html` 等直达链接会失效，需重新发布并更新外链；分享链接的 `sharecode` 机制不变。
- **应用托管**：评审面板只在登记域名下可用 —— 当前为 `https://microwave-ablation-prd.app.workbuddy.host`，换域名需重新登记，否则云服务按 Origin 拒绝请求。非登记域名会看到明确提示，而不是静默失败。
- **双远端**：`gitee` 为主仓（`devbigapp/mwa-platform`），`origin` 为 GitHub 镜像（`andli0626/demo-wbxr`，走 `ghfast.top` 加速拉取）。两个远端都指向同一 `main`。

```bash
git push gitee main    # 主仓
git push origin main   # GitHub Pages 重新发布
```

## 已知限制

- **评审面板的地域限制**：`file://`、`localhost` 与非登记域名一律被 Origin 校验拒绝，这是设计如此，正文阅读不受影响。
- **`docs/prd.html` 不是自包含的**：44 张截图以 `../demo/shots/` 引用，单文件拷走会掉图；概览页则相反，图表库内联、1 MB 体积换取单文件可离线。
- **分发的最小集合**：`docs/` + `demo/shots/`。若把 `docs/` 单独发布到站点根，需要把 `demo/` 也一起放到同级，否则截图与演示系统入口 404。
- **仓库体积**：`docs/media/` 视频与 `docs/tools/promo/` 素材合计约 56 MB，克隆偏慢；`docs/tools/promo/segs` 为可再生的中间产物。
- **字体路径**：`promo_build.py` 的 `FONT` 指向 macOS 系统字体，非 macOS 需改这一项；其余路径已相对化。
- **PPTX 工作稿**：`docs/media/2027医疗器械技能大赛汇报V1.0.17.pptx` 未纳入版本管理，克隆仓库不会带上它。
- **大页面首屏**：`docs/overview.html` 1 MB，慢网下首屏偏慢；GitHub Pages 跨境线路更明显，建议走分享链接。
- **分享链接偶发 502**：本次核对时首请求返回 502、复测即 200，属网关瞬时问题，重试即可。

> 早前版本 README 记录的「`docs/overview.html` 内联 ECharts 语法错误导致图表不渲染」已复核**不复存在**：两段内联脚本均通过 `node --check`，无头 Chromium 实测折线图与柱状图正常渲染。该条作废。

## 变更记录

| 提交 | 内容 |
| --- | --- |
| 工作区（未提交） | 文档规范化：`docs/` 根只留站点页面与资源，7 份文档源移入 `docs/doc/` 并 `01–08` 编号；删除 3 份 `.html` 阅读版与根目录重复 PPTX；门户新增「文档中心」入口；README / 文档内链同步更新 |
| 工作区（未提交） | 同步 demo v2.0 文档：README（规模 / 权限 / 索引 / 变更记录）、PRD 母本升级 v1.7（新增 §9.12）、代码实现说明新增 §12 |
| `ea4b271` | demo 升级 v2.0（七步闭环 + 12 技能 + 持久化）+ 大赛新功能 PRD + 改造计划/验收报告；收尾目录迁移（页面/资源/工具移入 `docs/`）并更新 README |
| `1bb9886` | 按静态交付物规范重排目录：`media/` 收二进制交付物、`tools/promo/` 收生成工程、`docs/` 收访问 shortcut；脚本与清单路径全部相对化 |
| `ad0753b` | 新增产品推广素材（`promo/` 全链路 + 两支持片） |
| `b2261a2` | README 补在线地址，截图数对齐 44 张 |
| `a5e68aa` | PRD 同步 v1.6，重新渲染 `docs/prd.html` |
| `3b7214a` | 新增 AI 辅助诊断模块，界面全面去演示化 |
| `5692b4f` `8269880` | 接入云服务（评审意见）并处理非登记域名提示 |

## 说明

- 文档中的机构、人员、设备编号与遥测数值均为演示用虚构数据。
- 项目处于需求分析阶段，**不含生产代码**；演示系统为交付形态验证，不可用于临床。
