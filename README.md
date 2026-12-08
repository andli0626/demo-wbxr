# AI 精确微波消融仪全周期管理平台 · 需求交付物

产品需求分析阶段的完整交付物集合，包含产品需求文档、平台能力概览、可交互演示系统与 PRD 编写过程说明。

门户、概览、编写过程三页为**单文件自包含 HTML**（样式、脚本、截图全部内嵌）；`prd.html` 的正文与样式同样内嵌，44 张截图则以相对路径引用同仓库的 `demo/shots/`，按需加载，首屏更快。全部页面无外部依赖，可离线打开。右下角的**评审意见**面板接入云数据库，供评审人逐条留言、跨设备同步，断网时自动降级为提示，不影响正文阅读。

## 在线预览

- **分享链接**：https://microwave-ablation-prd.app.workbuddy.host/?sharecode=DHCR6JG5YK
- GitHub Pages：https://andli0626.github.io/demo-wbxr/

两处内容一致。分享链接走国内节点，打开即可访问全部页面；GitHub Pages 为跨境线路，大页面（如 1 MB 的概览页）加载较慢，建议优先用分享链接。

## 目录结构

```
.
├── index.html          门户导航页（站点入口）
├── prd.html            产品需求文档（完整 PRD，含 44 张界面截图）
├── overview.html       平台能力概览（汇报型单页）
├── prd-process.html    PRD 编写过程说明
├── assets/
│   └── review.js       评审意见面板（云服务接入，自注入样式）
├── demo/
│   ├── index.html      可交互演示系统（纯前端，可点击操作）
│   └── shots/          演示系统界面截图（44 张）
└── docs/
    ├── PRD-AI精确微波消融仪全周期管理平台.md   PRD Markdown 源文档
    └── 云服务接入与部署计费说明.md             改动详情 + 云部署全流程 + 计费口径
```

> 云服务的改动清单、部署步骤与计费规则见 [`docs/云服务接入与部署计费说明.md`](docs/云服务接入与部署计费说明.md)。

## 内容概要

| 交付物 | 文件 | 说明 |
| --- | --- | --- |
| 产品需求文档 | `prd.html` | 业务背景与目标、角色与权限矩阵、11 类演示身份、设备全生命周期闭环、告警与工单、质控校准、报表指标、审计合规，字段级定义 |
| 可交互演示系统 | `demo/index.html` | 登录与角色切换、指挥大屏、设备档案、遥测详情、告警中心、工单看板与抽屉、质控向导、报表、权限审计 |
| 平台能力概览 | `overview.html` | 平台定位、核心能力图谱、六步业务闭环、数据与集成架构、价值指标 |
| PRD 编写过程说明 | `prd-process.html` | 需求来源、信息采集与验证方法、文档结构与取舍依据、评审迭代记录 |

## 评审意见（云服务）

门户页、`prd.html`、`overview.html`、`prd-process.html` 右下角均有「评审意见」入口。一次评审的留言应该是共享的，所以这里不做登录，任何人可提交、所有人可读。

**数据模型**（表 `review_comments`）

| 列 | 类型 | 说明 |
| --- | --- | --- |
| `id` | bigint identity | 主键 |
| `doc_key` | text | 文档标识：`portal` / `prd` / `overview` / `prd-process` / `demo` |
| `section` | text | 章节或位置，自由文本，≤80 字 |
| `severity` | text | `blocker` / `major` / `normal` / `minor` |
| `author` | text | 昵称，≤40 字 |
| `content` | text | 意见正文，1–1000 字 |
| `client_tag` | text | 浏览器本地标识，仅用于在列表里标出「我提的」，不是安全边界 |
| `created_at` | timestamptz | 默认 `now()` |

**访问控制**（RLS 已启用，两条策略）

- `rc_read_all`：`anon` / `authenticated` 可读全部（评审需要互相看到意见）。
- `rc_insert_any`：`anon` / `authenticated` 可插入，但 `WITH CHECK` 校验字段长度、`severity` 枚举与 `doc_key` 白名单。
- 没有 update / delete 策略 —— 意见只追加不修改，保留评审留痕。

**实现要点**（`assets/review.js`）

- SDK 走 CDN（`@tencent-ai/workbuddy-cloud-sdk@dev`），**懒加载**：页面空闲或首次打开面板时才拉取，正文渲染不被阻塞。
- 客户端只持有 `publicConfig` 的公开值（`endpoint` / `publishableKey` / `oauthRelayBaseUrl`），服务端按 Origin 精确校验。
- 断网或 CDN 不可达时：面板显示明确错误与「重试连接」，提交按钮置灰，正文照常阅读 —— 不静默失败，也不静默降级成本地存储。
- 样式自注入且仅作用于 `#rc-root` 子树，不污染宿主文档；打印时自动隐藏。

## 本地查看

```bash
python3 -m http.server 8000
# 访问 http://localhost:8000
```

> 注意：`file://` 或 `localhost` 打开时，评审面板会因为 Origin 与服务端登记的不一致而被拒绝 —— 这是设计如此。正文不受影响。

## 部署说明

仓库本身即静态站点，无需构建步骤。部署到任意静态托管即可，入口为 `index.html`。

若要让评审面板可用，需部署在应用登记的域名下（`https://microwave-ablation-prd.app.workbuddy.host`），换域名需重新登记，否则云服务会按 Origin 拒绝请求。

## 已知问题

- `overview.html` 内联的 ECharts/ZRender 包存在语法错误（`SyntaxError: Invalid or unexpected token`），导致该页图表不渲染、`echarts is not defined`。此为交付文件本身的历史问题，与部署链路无关；正文与 KPI 文案正常。修复需要重新生成该页的图表脚本。

## 说明

- 文档中的机构、人员、设备编号与遥测数值均为演示用虚构数据。
- 项目处于需求分析阶段，未包含生产代码。
