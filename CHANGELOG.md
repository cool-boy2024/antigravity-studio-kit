# 更新日志（CHANGELOG）

本项目遵循 [语义化版本（Semantic Versioning）](https://semver.org/lang/zh-CN/) 规范。

## [v1.6.4] - 2026-12-22

修复输入框顶部流光轨道与哈基米站位切入「本机 / 项目 / 本地检出」顶部上下文条的问题，并将其收敛为更克制高级的 `1.5px` 绯红→紫藤→冰蓝彗尾细轨。

### ✨ 定位修复与细节打磨
- 新增 `getComposerOuterAnchorEl(composer)`：自动识别并向上吸附到包含顶部「本机 / 项目 / 本地检出（This Computer / Local Checkout / Worktree）」栏的外层圆角输入框容器，确保 `#agy-composer-sprint-bar` 与哈基米均严丝合缝贴合**整个输入框最顶部外沿**，绝不穿过文字或悬浮在卡片中间。
- 将 `#agy-sprint-rail` / `#agy-sprint-comet` 精修为 `1.5px` 静奢渐隐细轨与 `3.5px` 纤细发光彗尾，视觉上与思考深度滑块、控制中心、额度看板及更新卡片保持高度一致。

## [v1.6.3] - 2026-12-22

全新重构 **「极简高定 × 纤细流光彗尾」更新卡片与更新弹窗**，并上线 **2 分钟自动巡检 + ETag 零配额复用 + 空闲自动无感热更新**，新版本发布后用户端可第一时间自动感知并用上。

### ✨ 更新体验全面升级
- **全新高定更新卡片（`#agy-kit-update-btn`）与更新弹窗（`#agy-kit-update-pop`）**：
  - 统一延续「思考深度滑块 / 控制中心 / 额度看板」视觉语言：磨砂玻璃胶囊、顶部 `1.5px` 绯红→紫藤→冰蓝流光彗尾线、呼吸微光点、精致 SVG 箭头与双行版本排版；
  - 控制中心右上角版本号角标在有新版本时自动切换微光高亮态（`v1.6.2 · 新版 v1.6.3`）；
  - 弹窗内置 **「新版本自动静默热更新」开关**（默认开启，可随时关闭）与流光校验进度条。
- **自动巡检 + 空闲自动热更新（不打断输入/生成）**：
  - `renderer.template.js` 新增 `startAutoUpdateWatcher()`：启动 3 秒首检、每 **2 分钟** 周期检查、切回窗口立即检查（多窗口共享 `90s` 本地冷却）；
  - 检测到支持热更新的新版本且用户当前空闲（未聚焦输入框、未流式输出）时，自动下载并校验 SHA-256 后平滑刷新应用；若正在输入/生成，则高亮侧栏卡片并在空闲后自动续上（失败自动记录版本号避免反复重试）；
  - `injector/custom-theme-main.js` 缓存周期缩短至 **2 分钟**，`/check?soft=1` 保留 `If-None-Match` ETag 复用，GitHub `304` 响应 **0 API 配额消耗**，且完全兼容旧版 `app.asar` 注入器。

### ✨ 全站开关与按钮灵动液态弹簧修复
- **修复「开关切换生硬」根因（全局排查 6 类控制中心开关 + 4 类弹窗/主题开关）**：
  - 此前 `toggle-mcp`、`toggle-rule`、`toggle-plugin`、`toggle-skill`、`toggle-auto-eco`、`toggle-truncator` 均在后台请求返回后直接 `innerHTML` 重建整页 DOM，导致滑块无过渡瞬移且有网络延迟感；
  - 新增 **0 ms 乐观就地切换 + 270 ms 过渡保护窗口**，确保滑块在原 DOM 节点上顺滑播放完完整弹性动画后才刷新数据；若后端失败自动弹性回滚并提示原因。
- **Apple iOS/macOS 同款液态弹性曲线**：
  - 全面升级 `.agy-cc-switch`（38×22 / 16px 圆点，四向严格 2px 匀称边距）与 `.agy-wuhun-switch`（36×20 / 16px 圆点，覆盖主题菜单与自动更新开关）：`0.34s cubic-bezier(0.34, 1.38, 0.50, 1)` 弹性滑动 + `:active` 按压液态拉长形变；
  - 统一优化 `.agy-cc-btn-add`（`+ 新增` 黑白高定胶囊）与预设/筛选/图标/操作按钮微按压触感（`scale3d(0.955)`）。

## [v1.6.2] - 2026-12-22

将壁纸升级为**全应用无缝嵌入的灵动光学流光画布**，并显著缩短热更新缓存检测周期，修复「刷新后未及时看到新版本」的体验问题。

### ✨ 灵动光学画布与全局无缝融合
- **动态流光丝带层（`#agy-ambient-canvas`）**：
  - 新增 3 条横跨全窗口（侧栏 → 顶栏 → 主画布 → 输入框）的液态光学玻璃极光丝带，搭配柔和折射高光边缘与鼠标微视差跟随，并随哈基米工作状态（待命/编写/终端）平滑呼吸；
  - 重新校准浅色模式光效系数（`lightMul: 0.7 → 0.92`）与六套壁纸专属流体色板，告别浅色模式「几乎静止看不见」的问题；维持 `0.5×` 离屏低开销、自适应 `lowPerf` 降级与 `prefers-reduced-motion` 自动静止。
- **全窗口无缝玻璃嵌入（兼容 `原生界面` / `晨光画布` / `暖纸书房` / `极简工作台`）**：
  - 统一透出顶栏（`header` / `[role="banner"]` / `[data-testid*="header"]`）与欢迎页横条底色（`isWelcomeStrip`），彻底消除深灰横带割裂感；
  - 侧栏改用纵向渐变苹果风半透玻璃并保留零 `backdrop-filter` / `transform` 合成层原则，确保侧栏弹出菜单绝不被裁切；行悬停与选中态升级为柔和折射胶囊；
  - 默认初始壁纸改为跟随明暗极性匹配（浅色默认 `mist-jade` 岚雾青瓷，深色默认 `obsidian-silk` 墨曜丝韵）。
  - `#agy-wallpaper-layer` 呼吸节奏从 `30s` 优化至丝滑 `22s`。

### ⚡ 热更新检测加速
- `injector/custom-theme-main.js`：GitHub Releases 缓存 TTL 从 `30 分钟` 缩短至 **`5 分钟`**（复用 ETag `304`，不消耗 API 配额）；
- `theme/renderer.template.js`：新增启动后 4 秒轻量自动检测挂钩 `maybeTriggerAutoUpdateCheck()`（3 分钟本地冷却防频繁请求），即使旧版 `app.asar` 注入器在热更新后也能更及时弹出更新提醒。

## [v1.6.1] - 2026-12-22

彻底补全模型选择菜单、思考强度子菜单、自定义「思考深度」滑块、欢迎页与高频系统界面汉化，并全面重绘 6 套大厂旗舰风范光学玻璃壁纸与极性感知毛玻璃蒙层，解决浅色模式背景发灰与中英文混杂问题。

### ✨ 旗舰壁纸与光学画布升级（Wallpapers & Glass）
- **6 套大厂旗舰风范壁纸重绘（1344×756 轻量高清，总计仅 307 KB）**：
  - 浅色旗舰：`mist-jade`（岚雾青瓷 · 羊脂瓷白与宋瓷青雾光学玻璃）、`hakimi-sky`（哈基米晴空 · 晨光白瓷与棱镜折射流光）；
  - 深色旗舰：`glacier-glass`（冰川浮光 · 深海蓝岩与烟熏冰川玻璃）、`obsidian-silk`（墨曜丝韵 · 液态阳极氧化钛金属丝波）、`amber-dune`（琥珀沙丘 · 雅致陶土与香槟古铜明暗雕塑）、`hakimi-dream`（哈基米梦境 · 午夜靛紫丝绒极光玻璃，告别旧版矢量弯月）。
- **极性感知光学蒙层（Polarity-Aware Veil）**：
  - 新增 `data-wp-tone="light|dark|auto"` 与 `--agy-wp-cross-alpha`：同极性壁纸通透度默认降至轻盈 `0.21` 还原真实玻璃光泽；浅色模式切深图 / 深色模式切浅图时自动柔和托底，彻底消除浅色压深图发灰发脏；
  - 同步升级侧栏苹果风通透磨砂分界线与 `.surface-composer` 悬浮光学玻璃阴影，并保持 120Hz 零重排约束（零 `:has(`、`background-attachment: fixed`、`mask-composite`）。

### ✨ 汉化彻底补全（Localization）
- **思考强度全链路中文化**：
  - `theme/localization_dict.json` 新增 `Low → 低`、`Medium → 中`、`High → 高`、`Minimal → 极低`、`Max → 最大`、`Off → 关闭`、`XHigh → 极高`、`Med → 中`、`Min → 极低`、`Ultra → 超高` 等全部档位词条，去重重复项 `Models & Usage` 并修正错别字 `copy link → 复制链接`（共 905 条）；
  - `EFFORT_SPECS` 显示标签统一改为中文（`关闭 / 极低 / 低 / 中 / 高 / 极高 / 最大`），彻底消除自定义「思考深度」滑块上的 `Extra High` 与 `Low / Med / High / XHigh` 英文残留；
  - 扩展 `REGEX_RULES` 完整支持 `Orchestrator` 前缀与 `New / 新` 后缀的模型+档位行（如 `Orchestrator Gemini Neon High → 调度模型 Gemini Neon 高`、`Gemini Neon Medium New → Gemini Neon 中 新`）；
  - 扩展 `EFFORT_INLINE_RX`、`stripEffortAndBadges`、`extractModelDisplayLabel` 与 `classifyFallbackDomModel` 完整兼容中英文双语档位与角标，确保汉化后滑块切档与模型匹配零故障（React 原生 `label` 不受影响）。
- **欢迎页 / 常用按钮 / 侧栏 / Git / 设置全量补词**：新增 **125+ 条** 高频词条（`Good to see you, <name>. What's next?`、`Build me a web app`、`Add a Gemini feature to my app`、`Bring over my setup from other Agentic Developer Tools`、`Local Checkout`、`Normal`、`Standard`、`Deep`、`Extended Thinking`、`Leaving Soon`、`Background Tasks`、`Artifacts`、`Terminals`、`Skills Used`、`Voice dictation`、`Forked from`、`Worked for`、`Ran for`、5 小时/每周额度提示、时长格式化等动态正则规则）。

### 🛡️ 测试保障（Tests）
- 新增词典零重复校验、中英文思考档位正则、`Orchestrator` 前缀/角标、`translateText` 实测用例与极性感知光学蒙层 CSS 校验。

## [v1.6.0] - 2026-12-22

响应实测反馈，全面上线 **macOS 原版→预览版全自动无损同步（含自动化任务 `sidecars`）**，并将 **额度看板（Gemini Pulse `ui.html` + 抽屉壳）** 与 **Token 体检与控制中心** 统一重构为 **极简高定毛玻璃 × 纤细流光彗尾（Quiet Luxury）** 设计语言。

### ✨ 新增与重构（Added & Redesigned）
- **全自动无损同步原版配置（零手动操作）**：
  - `gemini-pulse` Sidecar 启动时（仅限 macOS 隔离预览版）自动在后台非阻塞执行一次无损增量同步（包含 `plugins/`、`plugin_bin/`、`skills/`、附属资产补齐、`rules/`、`mcp_config.json`、`hooks.json`、非 Sidecar 项目配置以及 `sidecars/` 自动化任务）；可通过 `AGY_DISABLE_AUTO_SYNC_OFFICIAL=1` 关闭。
  - `install.py` 在 macOS 安装/更新时**默认自动同步原版缺失配置**（保留 `--no-sync-official` 跳过选项）。
  - 控制中心打开后检测到待同步项会自动静默触发一次同步并弹出精简提示（`autoAttemptedSig` 防重复循环）；安全边界保持不变：**迁移的 `sidecars` 默认 `"enabled": false` 且不复制 `projectId`，绝不复制钥匙串或 OAuth 凭据**。
- **额度看板 + 控制中心统一「极简高定 × 纤细流光拖尾」UI**：
  - 彻底重构 **Gemini 额度与上下文看板**（`#agy-pulse-drawer` 与 `plugins/gemini-pulse/sidecars/pulse/ui.html`）以及 **Token 体检与控制中心**（`#agy-cc-drawer`）：
  - **90% 克制建筑感毛玻璃 + 10% 精准彗尾光效**：去除嘈杂彩虹渐变按钮与厚重色块，改用通透深邃黑曜/瓷白磨砂玻璃（`blur(32px)`）、极细 `1px` 边框、留白更舒适的 `14px` 圆角卡片与无框编辑风图例；
  - 仅在核心能量处保留思考深度滑块同源的纤细绯红→紫藤→冰蓝流光：**顶部 `1.5px` 渐隐光轨**、**`5.5px` 精密液态配额进度条（带末端发光亮点珠）**、**`4.5px` 纤细渐层健康圆环**、**Tab 底部 `1.5px` 微光指示线** 与黑白高定主按钮悬停微光边。

### 🛡️ 测试保障（Tests）
- 扩展 `officialSync.test.mjs` 验证 `server.mjs` 启动自动同步挂钩、`install.py` 默认自动同步开关、`ui.html` 额度彗尾进度条、控制中心静默自动同步函数与 120Hz CSS 约束。

## [v1.5.0] - 2026-12-22

修复 B 站用户反馈的 **macOS 原版「自动化任务（`sidecars`）」未随配置同步** 问题，全面适配官方 **Antigravity App `v2.42.0` / CLI `1.5.30` / 新模型 `Gemini Helium`**，并将 **Token 体检与控制中心** 升级为与思考深度滑块同源的 **「绯红液态 × 幽蓝紫藤拖尾」** 120Hz 流光质感界面。

### ✨ 新增与修复（Added & Fixed）
- **自动化任务（`sidecars/`）无损安全同步（修复用户反馈）**：
  - 双端同步引擎（`scripts/sync_official_config.py` 与 `platformAdapter.mjs`）新增扫描并完整复制 `~/.gemini/config/sidecars/<id>/`（包含 `sidecar.json` 与同目录辅助脚本），自动跳过 `runtime.json` / `port.txt` / `__pycache__`，并对 `command` / `args` / `env` 中仅在真实主目录存在的 `~/` 路径执行重定位。
  - **严格遵循官方权限安全边界**：迁移后的全局自动化任务在预览版 `config.json` 中**一律默认写入 `"enabled": false` 且绝不复制原机 `projectId`**，提示用户在「自动化任务」面板审阅权限后再开启，杜绝静默绕过权限弹窗。
  - 控制中心顶部同步提醒条、同步卡片徽章、AI 一键补齐指令与 `install.py` 提示行全面补齐「自动化任务 ×N」统计展示。
- **官方最新版 `v2.42.0` / `CLI 1.5.30` / `Gemini Helium` 适配**：
  - `codex.css`、`renderer.template.js` 与 `telemetry.mjs` 新增 **`Gemini Helium`（`helium`）** 模型专属色标与配额池归类，同时完善 `hydrogen` 配额池回退。
  - 词典 `theme/localization_dict.json` 新增 `Needs review`、`Reveal`、`Mute Tab`、`Unmute Tab`、`Save Image`、`Scroll to top`、`Fork Conversation`、`Hide name and email`、`Runs in`、`Same conversation each run`、`New conversation each run`、`Show tool arguments`、`Models & Usage`、`Extra High` / `Extra` 等 18 条 v2.38–v2.42 官方界面词条。
  - 同步 `mcp_config.json` 后在 POSIX 平台自动加固为 `0600` 仅所有者可读写（对齐官方 CLI 安全策略）。
- **Token 体检与控制中心「绯红液态 × 幽蓝紫藤拖尾」UI 重设计（120Hz 零重排）**：
  - 复用思考深度滑块同源色系（`#4c0b1a → #881337 → #e11d48 → #9333ea → #38bdf8 → #e0f2fe`），全面升级抽屉顶部流光拖尾线、环境光晕、渐层图标徽章、省流胶囊彗星扫光、Tab 指示器底光轨、SVG 渐层发光健康度圆环、液态高光配额进度条（`--%` 加载态改为流光骨架屏）、发光四色 Token 分段条、开关与主按钮质感；严格保持零 `:has(`、零 `background-attachment: fixed`、零 `mask-composite`。

### 🛡️ 测试与跨平台修复（Tests）
- 修复 `officialSync.test.mjs` 在 Windows 环境下的两项误报（NTFS 无 POSIX `0o111` 可执行位校验、跳过 WindowsApps `python3` 占位符并自动定位真实 Python 解释器）。
- 新增自动化任务（`sidecars/`）Node/Python 双端一致性、权限隔离（强制 `enabled: false` 且无 `projectId`）、幂等性、`~/` 路径重定位、控制中心渲染徽章、`gemini-helium` 色标与配额归类及编译产物检查。

## [v1.4.3] - 2026-12-11

针对 macOS 原版配置同步与客户端热更新的真实使用边界完成深度体检与加固，进一步提升实际体验与可靠性。

### ✨ 真实体验加固（Hardened & Improved）
- **插件商店 CLI 二进制同步（`plugin_bin`）**：同步原版插件时，自动将对应 `~/.gemini/antigravity/plugin_bin/<name>/` 命令行二进制（如 `gdrive`、`gmail` 等）保留可执行权限同步至预览版 `antigravitycommunitypreview/plugin_bin/`，同时严格跳过 `plugin_data/` 隔离账号缓存。
- **多文件 Skill 附属资产增量补齐**：若用户此前通过纯热更新仅同步了 `SKILL.md`，后续运行完整同步时自动探测并仅补齐缺失的 `scripts/`、`references/`、`assets/` 子文件，绝不覆盖用户已改动的 `SKILL.md`。
- **MCP `~/` 相对主目录路径自动重定位**：同步原版 `mcp_config.json` 时，自动检测在真实用户主目录存在但在预览沙盒 `$HOME` 不存在的 `~/...` 路径并转换为真实绝对路径，避免在预览版启动 MCP 报 `ENOENT`。
- **内置插件开关同步 & 停用规则防护**：精准同步官方内置已启用插件（如 `swarm`）配置，同时在 `v1.4.1` 热更新降级路径中严格跳过已停用的 `.disabled` 规则，杜绝生成 `*.disabled.md`。
- **大批量 Skills（>15 个）防卡顿智能分流**：纯热更新降级模式下检测到大量 Skills 时，毫秒级同步 MCP 与 Rules，并将大批量多文件 Skills 直接交由一键 AI / 终端全目录同步（避免逐个 HTTP 请求卡顿与附属脚本丢失）。
- **控制中心版本号一键手动检查更新**：控制中心顶部版本徽章支持直接点击，立即触发 `POST /check` 检查 GitHub 新版 Release（免等 30 分钟缓存）并智能自适应上下弹出位置。

### 🛡️ 测试保障（Tests）
- 扩展 `officialSync.test.mjs` 与 `controlCenter.e2e.test.mjs`，完整覆盖 `plugin_bin`、Skill 附属补齐、MCP `~/` 重定位、批量 Skills 分流、停用规则防护、Windows 严格隐藏、`check-kit-update` 手动检查更新及真实 HTTP 鉴权 E2E（**38/38** 单元与 E2E 测试全绿，`verify_kit.py` 全项通过）。

## [v1.4.2] - 2026-12-11

针对 **macOS 隔离预览副本（`Antigravity Community Preview.app`）** 用户反馈的原版插件与配置同步痛点，新增**全链路一键无损同步原版配置**能力（支持客户端内一键热更新直接迁移 + 命令行 `--sync-official` 全量目录迁移），同时优化大上下文缓存驱逐误报与双平台登录排障文档。

### ✨ 新增与优化（Added & Improved）
- **macOS 客户端内「一键无损同步原版 Antigravity 配置」（热更新即用）**：
  - 在 **Token 体检与控制中心**（Tab 1 顶部提醒条 / Tab 2 开关控制 / Tab 3 省流工具箱）新增 macOS 隔离副本专属同步卡片，自动检测原版 `~/.gemini/config/` 中尚未同步至预览版的插件、Skills、Rules、MCP 与 Hooks。
  - **双模式无缝兼容**：新版 Sidecar 通过新增 `/api/control-center/sync-official/status` 与 `/apply` 接口一键全量递归复制完整插件目录、多文件 Skills、Rules、MCP、Hooks 与非 Sidecar 项目配置，并自动备份合并 `config.json`；若仅通过客户端内一键热更新升级（尚未重启更新 Sidecar），前端会自动降级利用既有 CRUD 接口**立即在界面内直接同步 MCP / Rules / Skills**，并为剩余多文件插件目录生成已避开 `$HOME` 沙盒陷阱（使用 `pwd.getpwuid()`）的一键 AI / 终端补齐指令。
  - **严格安全边界**：全程增量合并、绝不覆盖 `gemini-pulse` / `theme-canvas` 或已有自定义配置、跳过已在预览版停用的规则与技能，**严禁触碰官方 `/Applications/Antigravity.app` 或复制系统钥匙串、OAuth 登录凭据与历史对话数据库**。
- **跨脚本 CLI 与 AI 部署手册同步升级**：
  - 新增零依赖独立脚本 `scripts/sync_official_config.py`（支持 `--dry-run` 与 `--json`），并与 `install.py --sync-official` 集成；未传入该参数且检测到原版有待同步配置时自动打印清晰指引。
  - 更新 `README.md`、`AI_INSTALL.md` 与 `mac-preview/README.md`，明确说明 **Windows 原地补丁 vs macOS 零污染隔离副本** 架构差异及本地代码项目目录直接互通说明。
- **大上下文瞬时云端缓存驱逐精准归因**：修复 `wasteDetector.mjs` 将单轮大上下文云端瞬时缓存驱逐误判为永久前缀击穿的问题，并在控制中心准确分类提示。
- **双平台登录与账号使用排障手册**：新增 [docs/TROUBLESHOOTING_AND_ACCOUNT_GUIDE.md](docs/TROUBLESHOOTING_AND_ACCOUNT_GUIDE.md)，汇总 `loadCodeAssist: EOF`、`ineligible`、`403 VALIDATION_REQUIRED` 与历史反代申诉排查流程。

### 🛡️ 测试保障（Tests）
- 新增 `officialSync.test.mjs` 覆盖 Node 适配器、Python 脚本双端一致性、幂等性、钥匙串/运行态隔离及 `v1.4.1` 热更新降级路径（**34/34** 单元与 E2E 测试全绿，`verify_kit.py` 全项通过）。

## [v1.4.1] - 2026-12-02

为控制中心 **Tab 2 开关控制** 全面补齐 **MCP / Rules / Plugins / 独立 Skills 全量增删改查（CRUD）** 能力，并重构卡片为清爽不拥挤的两行结构与抽屉内 120Hz 全宽侧滑编辑层。

### ✨ 新增与优化（Added & Improved）
- **统一实时检索与作用域筛选（查）**：新增紧凑搜索框与作用域胶囊（`全部 / 预览版沙盒 / 系统全局 / 当前项目 / 插件`），支持实时过滤 4 类资产且自动保持输入光标位置。
- **两行整洁卡片排版**：所有 MCP / Rules / Plugins / Skills 卡片统一为「首行：标题（可点击打开）+ 极简矢量编辑/查看图标 + 开关；次行：作用域/Token 徽章 + 右对齐 MCP 白名单下拉胶囊」，彻底消除窄抽屉内的按钮拥挤与错行。
- **120Hz 抽屉内侧滑全宽编辑层（增 / 改 / 删）**：
  - **MCP 服务**：支持跨作用域新增、重命名、`Stdio 命令行 / HTTP·SSE` 切换、`args / env / headers / eager` 编辑与原始 JSON 折叠预览。
  - **Rules 规则**：支持新建/重命名 `*.md`、Markdown 全文编辑、实时 Token 估算与内联炸弹提示；`AGENTS.md` 与插件内置规则支持安全查看与保护。
  - **独立 Skills & Plugins**：支持新建脚手架（自动补齐 `SKILL.md` frontmatter 或 `plugin.json` 并写入 `config.json`）、元数据编辑及插件资产清单速览。
- **安全与无损兜底**：
  - 底部删除采用内联两步确认（`删除` → `确认删除 / 取消`）；所有 JSON 与规则变更自动生成 `.bak` 备份；Skill 与插件删除安全移入隐藏回收站 `.skills-trash` / `.plugins-trash`。
  - 核心插件（`gemini-pulse`、`theme-canvas`）受保护不可误删；后端强制受管目录路径校验拦截越权读写。
- **采集与省流计数精度优化**：优化 `sqliteReader.mjs` 结合 `-wal` / `transcript.jsonl` 实时识别活跃会话并加速单会话定向切换；升级 `tokenToolbox.mjs` 按会话步进精准累计每轮省流。

### 🛡️ 测试保障（Tests）
- 扩展 `controlCenter.e2e.test.mjs` 完整覆盖 MCP / Rules / Skills / Plugins 四类全生命周期 CRUD、备份与越权路径拦截（**31/31** 单元与 E2E 测试全绿，`verify_kit.py` 全项通过）。

## [v1.4.0] - 2026-12-01

推出全新 **「Token 体检仪与全量控制中心（Token Control Center）」**，打通真实只读 SQLite 账单采集、7 大红灯浪费检测、MCP/Rules/Plugins/Skills 精细化无损开关、主动省流工具箱，以及与 ✦ 哈基米桌宠和 Gemini 思考深度滑块的 120Hz 实时联动。

### ✨ 核心新增（Added）
- **三 Tab 120fps 磨砂玻璃「Token 体检与控制中心」**：
  - 底栏状态区新增极简微标（健康度圆点 + `缓存命中率% · 配额%` + 省流/长对话提醒标识），点击一键呼出单弹窗三 Tab 磨砂面板（原生适配 4 套主题与暗色模式，零 `:has(`、零 `background-attachment: fixed`）。
  - **Tab 1 体检总览**：0–100 Token 健康度环形评分（优/良/警/危）、今日已省 Token 实时统计、官方 5 小时/每周配额池进度条（显式标注「官方实时配额 / 本地估算降级」）、四色 Token 构成条（首次输入 Fresh / 缓存命中 Cache / 思考推理 Thinking / 生成输出 Output）与 7 大红灯浪费账单（附一键修复动作）。
  - **Tab 2 开关控制**：内置「极致省流 / 专注写码 / 全量火力」预设胶囊与自定义预设管理（切换触发 120fps 滚动省流数字动画）；支持 MCP **Server 级原生 `disabled` 开关**、**Tool 级细粒度 `enabledTools` 白名单折叠勾选**与 **`eager` 预加载红标预警一键切回 `lazy`**；支持 Rules 开关（`.agents/rules.json` `exclude` 无损启停）与 **`@[label](path)` 全文内联炸弹扫描**（标出行号与 `@filename` 降级建议）；支持 Plugins（展示常驻 Rules 开销、生命周期 Hooks 徽章与按需 Skills）及独立 Skills 目录隔离启停。
  - **Tab 3 省流工具箱**：一键预览并智能合并生成项目 `.antigravityignore`、联动现有 Gemini 思考深度滑块的 **自动省流档位开关**、长对话减肥阈值（`60k` / `100k` / `200k`）与交接摘要 Prompt 一键生成复制、终端超长报错堆栈智能截断器（头 30 行 + 尾 50 行），以及 `useAiCredits` / `useG1Credits` 付费额度保护锁。
- **只读不可变 SQLite 四色采集器与 7 大红灯审计引擎**：
  - `audit/sqliteReader.mjs` 严格采用 `?mode=ro&immutable=1` + `PRAGMA query_only = ON` 打开 `conversations/*.db`（绝对零写锁、绝不改写磁盘），内置零依赖 Protobuf 解码器精准拆分四色 Token，并与 `transcript.jsonl` 按 `step_index` 融合。
  - `audit/wasteDetector.mjs` 实现全部 7 条真实机制检测规则：`WASTE_CACHE_BUST`（前缀缓存击穿）、`WASTE_EAGER_MCP`（MCP 预加载/空载税）、`WASTE_RULE_INLINE`（Rule 内联炸弹）、`WASTE_BG_AUTOMATION`（后台自动化偷跑/付费兜底风险）、`WASTE_AGENT_LOOP`（死循环与异常重试/高频压缩）、`WASTE_DIRTY_CTX`（脏上下文与超长堆栈）、`WASTE_OVERTHINK`（简单任务重度思考）。
- **跨平台配置 Adapter 抽象层**：新增 `adapters/platformAdapter.mjs`（`IPlatformConfigAdapter`），完整实现 `AntigravityAdapter`（所有配置写入均先自动生成 `.bak` 备份与原子替换），同时内置 `ClaudeCodeAdapter`、`CodexAdapter`、`CursorAdapter`、`DeepSeekHarnessAdapter` 路径探测与影子配置扩展骨架。
- **✦ 哈基米事件总线与思考滑块省流联动**：暴露 `window.__AGY_HAKIMI__` 与 `CustomEvent('agy:hakimi')`，命中缓存击穿/死循环/后台偷跑红灯时哈基米切换警报光晕并弹可点击警报气泡；关掉吃灰 MCP 或切换省流预设时触发转圈庆祝与 `+每轮省下 X.Xk Tokens` 上浮飘字。

### 🛡️ 测试与质量保障（Tests & Security）
- 新增零依赖单元测试与沙箱化 Sidecar E2E 联调测试（`audit.test.mjs` + `controlCenter.e2e.test.mjs`，24/24 全部通过），验证只读无锁、无损 `.bak` 修改、7 大规则正反例边界与完整 `/api/control-center/*` 链路。
- 严格遵守零代理劫持、不触碰 TUN 路由原则，与 Clash Verge TUN 模式全程零冲突；扩展 `scripts/verify_kit.py` 覆盖全部新增 ESM 模块语法、120Hz CSS 门禁、回环鉴权与开源脱敏扫描。

## [v1.3.0] - 2026-11-27

全面升级三套主题（极简工作台 / 暖纸书房 / 晨光画布）的模型选择弹窗与底部输入栏视觉体验，保持 120Hz 零重排与暗黑模式自动联动。

### ✨ 视觉与交互升级（Changed & Added）
- **液态毛玻璃模型选择弹窗**：模型选择浮层升级为半透明磨砂玻璃表面（高光描边 + 多层柔和投影），同时保持其他系统弹窗与设置面板的实底高可读性，零半透明穿帮。
- **模型专属彩色圆点与思考档位色字**：自动识别 Gemini 4 Neon / Carbon / Argon / Hydrogen / Flash、Claude Opus / Sonnet 及 GPT-OSS 等模型，为每个选项挂载专属语义彩色圆点，并让档位标识（`High` / `Medium` / `XHigh` 等）跟随模型主色高亮。
- **酒红液态高光 `Orchestrator` 按钮与 `思考强度` 滑块**：弹窗底部的 `Orchestrator` 开关胶囊与 `思考强度` 进度滑块全面升级为立体深酒红高光渐变质感，搭配白色立体滑块手柄与红色档位标签，兼容 Radix Slider 与原生 range 控件。
- **底部输入栏三项实时指标胶囊 + 当前模型主色高亮**：将底部单圆环升级为精简三项内联状态条（上下文占用 `%` / 5 小时配额余量 `%` / 每周配额余量 `%`，搭配独立极简图标与阈值告警着色），紧邻主色高亮的模型切换按钮，悬停速览与点击展开 Pulse 侧边抽屉完整保留。
- **词典同步优化**：补充并统一 `Main Agent → 主 Agent`、`Thinking effort / Reasoning effort / Thinking level → 思考强度`。

## [v1.2.0] - 2026-11-26

**Antigravity Studio Kit** 首个面向跨平台（macOS & Windows）完整发布的工作台增强大版本，全面升级就地并行追问、全量中文汉化、四套 120Hz 零重排主题、✦ 哈基米双源测速动画、Pulse 512K/1M 仪表盘、macOS 双层钥匙串隔离架构及 AI 零门槛自动部署体验。

### ✨ 新增功能（Added）
- **独立并行子助手就地划词 / 悬停追问**：选中回答或代码片段即可在旁侧呼出追问浮层，后台唤起独立并行子助手并自动复用当前会话的**同款模型与主任务全局上下文**；即使主任务正在运行也能并行秒答，不占用底部输入框排队、不新建杂乱侧栏对话、不污染主对话流，支持「复制回复 / 定位到对话流 / 最小化旁注」。
- **四套 120Hz 零重排视觉主题 + 深色自动联动**：内置 **极简工作台（`codex`）**、**暖纸书房（`claude`）**、**晨光画布（`google`）**、**原生界面（`off`）** 四套严格作用域隔离皮肤，同步联动宿主深色模式；顶部工具栏胶囊支持左键循环切换、点击 `▾` 或右键直选。
- **全量增量中文汉化（完整覆盖安全审批弹窗）**：内置 755+ 词条词典（`theme/localization_dict.json`），采用 2.4ms 帧预算分帧引擎与单条预编译正则缓存，完整覆盖命令执行与工具授权安全审批弹窗，同时 O(1) 跳过回答正文、代码块与编辑器。
- **✦ 哈基米升级（全边框漫步 / 360° 转圈跳舞 + 双源实时测速）**：7 帧透明 PNG 预解码零重排图层，支持沿输入框全边框自由漫步与完成任务 360° 欢快转圈跳舞，结合渲染流与 Pulse 遥测实现双源实时 `tok/s` 测速展示，右键随时收纳为轻巧胶囊。
- **Pulse 512K / 1M 上下文与官方配额池仪表盘**：输入框集成上下文圆环与侧滑抽屉，一键切换 **512K 自动压缩线** 与 **1M 物理上限**，展示缓存命中率、官方 5 小时/每周配额池与近 7 日用量趋势；常规 12s 轮询压至 `<2KB`（降幅 99.5%），静态元数据按 1 小时缓存，抽屉收起立即断开全量 SSE。
- **macOS 零污染隔离预览 + 双层钥匙串防弹窗架构**：官方 `/Applications/Antigravity.app` 100% 保持只读，独立构建并本机 ad-hoc 签名 `~/Applications/Antigravity Community Preview.app`；结合 Chromium `--use-mock-keychain` 与隔离自动解锁登录钥匙串（含升级防 ACL 弹窗 `CDHash` 守护），彻底告别反复输入密码与钥匙串警告；支持运行中 `--stage` 预构建与 `swap_and_launch.py` 原子切换。
- **AI-First 零门槛自动部署套件**：新增 [`AI_INSTALL.md`](AI_INSTALL.md)、[`AGENTS.md`](AGENTS.md) 与 [`CLAUDE.md`](CLAUDE.md)，用户只需将仓库链接与一句话指令发给 Antigravity AI、Claude Code 或 Codex，即可由 AI 自动完成环境预检、安全自检与部署。
- **完整 Release 打包与 SHA-256 静默热更新**：内置后台 ETag 304 静默更新检测与 SHA-256 校验原子热替换；`scripts/build_release_assets.py` 与 GitHub Actions 自动产出 `kit-hot-update.json`、`theme.css`、`renderer.js`、`localization_dict.json`、`antigravity-studio-kit-v1.2.0.zip` 与 `SHA256SUMS`。

### 🛡️ 安全与性能优化（Security & Performance）
- **120Hz 高刷屏治理**：全面清除 `:has(`、`background-attachment: fixed` 与 `mask-composite`，改由 `html[data-agy-theme]` / `html[data-agy-dark="1"]` 单属性翻转驱动，配合 `scripts/verify_kit.py` 静态回归门禁。
- **设置面板与浮层下拉菜单完整兼容**：修复亮/暗模式下设置页面与 Radix 下拉菜单的透明穿帮、遮挡与层级冲突问题，确保所有弹窗实底清晰、辅助栏关闭按钮正常响应。
- **Pulse Sidecar 回环安全加固**：严格绑定 `127.0.0.1` 动态端口，每次启动生成 24 字节随机令牌写入 `0600` 权限 `runtime.json`，强制校验回环 `Host` / `Origin` 白名单并纳入 `verify_kit.py` 自动化安全测试。
- **跨平台无损还原与基线守护**：Windows 端采用原地 V8 Pickle 4 字节对齐精准替换（完整保留全部 `app.asar.unpacked` 外置条目）并自动归档官方原包基线，支持 `python uninstall.py` 字节级无损还原。
