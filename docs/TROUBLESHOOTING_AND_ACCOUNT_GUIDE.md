# Antigravity 使用注意事项、登录排查与反代解封指南（Windows & macOS）

本手册面向 **Windows 与 macOS** 桌面端用户，汇总 Google Antigravity 日常登录与使用中最容易踩到的四类高频坑：**代理启动时序导致的 `EOF`**、**账号归属地区与节点地区导致的 `ineligible`**、**风控安全校验 `403 VALIDATION_REQUIRED`**，以及 **因反代/第三方套壳被封号后的唯一一次官方解封申诉流程**。

---

## 1. 登录初始化报 `loadCodeAssist: EOF`（代理启动时序坑）

### 典型现象
在浏览器中完成 Google OAuth 登录授权并回调到 Antigravity 后，界面停留在初始化阶段并报错：

```text
初始化账号时遇到意外问题。
Post "https://cloudcode-pa.googleapis.com/v1internal:loadCodeAssist": EOF
```

**常见困惑**：代理客户端（如 Clash Verge / v2rayN 等）明明已开启、浏览器能正常打开 Google，甚至同一台电脑上的另一个客户端窗口能正常使用，但当前窗口反复重试仍然报 `EOF`。

### 根本原因：抢跑启动 + 环境变量不会热更新
1. **后端进程依赖启动时的代理环境变量**：浏览器会实时跟随系统代理开关，但 Antigravity 底层 Go 后端（`language_server`）主要依赖**进程启动那一刻**继承到的 `HTTP_PROXY` / `HTTPS_PROXY` 环境变量。
2. **启动早于代理核心监听端口**：若开启了 Antigravity **开机自启**（或重启系统后自动恢复上次打开的窗口），它经常比代理软件核心监听本地端口（如 `127.0.0.1:7897`）早几秒到十几秒启动。
3. **已运行进程不会热更新环境变量**：无论 **macOS（`launchd`）** 还是 **Windows（用户/系统环境变量）**，已经启动的旧进程不会动态读取之后才写入的代理变量，导致该窗口一直绕过本地 HTTP 代理并反复断连报 `EOF`。

### 30 秒快速排查

#### macOS（终端）
```bash
# 1. 查看系统 launchd 当前是否已写入代理环境变量
launchctl getenv HTTPS_PROXY

# 2. 查看 Antigravity 后台 language_server 进程是否继承到了代理
PID=$(pgrep -f "language_server.*antigravity" | head -n 1)
ps -E -p "$PID" | tr ' ' '\n' | grep -i proxy
```
- **判断标准**：第 1 条有代理地址（如 `http://127.0.0.1:7897`），但第 2 条输出为空 → **100% 命中“启动过早未继承代理”**。

#### Windows（PowerShell）
```powershell
# 1. 查看用户/系统代理环境变量与 Windows 系统代理设置
$env:HTTP_PROXY; $env:HTTPS_PROXY
Get-ItemProperty "HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings" | Select-Object ProxyEnable, ProxyServer

# 2. 检查本地代理端口是否已正常监听（以 7897 为例，请替换为你的实际端口）
Test-NetConnection 127.0.0.1 -Port 7897
```
- **判断标准**：代理是在打开 Antigravity 之后才开启或刚修改过环境变量 → 当前已运行的 Antigravity 进程尚未生效。

### 解决办法与长期避坑
1. **立刻解决（彻底退出再重开）**
   - 先确认代理客户端已运行且本地端口监听正常。
   - **macOS**：选中 Antigravity 按 **`Cmd + Q` 彻底退出**（⚠️ 不要只点左上角红色关闭按钮，那样后台进程仍在运行），再重新打开。
   - **Windows**：右键**任务栏右下角托盘图标 → 退出**（或打开任务管理器结束所有 `Antigravity` 与 `language_server` 进程，⚠️ 不要只点窗口右上角 `×`），再重新打开。
2. **关闭 Antigravity 开机自启（避免每次重启复发）**
   - **macOS**：前往 `系统设置 → 通用 → 登录项与扩展`，取消 Antigravity 开机自启；重启 Mac 时取消勾选“重新登录时重新打开窗口”。
   - **Windows**：前往 `任务管理器 → 启动应用`（或 `设置 → 应用 → 启动`），禁用 Antigravity 开机自启。
   - **正确顺序**：始终**先等代理就绪并连通，再启动 Antigravity**。
3. **代理环境变量避坑（双平台通用）**
   - 只设置 `HTTP_PROXY`、`HTTPS_PROXY` 和 `NO_PROXY`（务必将 `127.0.0.1,localhost,::1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16` 加入 `NO_PROXY`，避免干扰本地回环通信）。
   - **不要设置 `ALL_PROXY=socks5://...`**，部分 Go / Node / gRPC 组件对 `socks5` 类型的 `ALL_PROXY` 兼容性不佳，容易引发 `EOF` 或 TLS 握手异常。

---

## 2. 提示 `not currently available in your location`（地区与账号归属地坑）

### 典型现象
```text
Sorry, this account is ineligible to use Antigravity...
Your current account is not eligible for Antigravity, because it is not currently available in your location.
```

### 核心排查（以下两项必须同时满足）
出现这条报错说明**网络已经连上 Google，不再是代理断连**，而是被 **① Google 账号本身归属国家/地区** 或 **② 代理分流出口地区** 拦截：

1. **最高频被忽略的坑：Google 账号本身的关联国家/地区是中国**
   - 哪怕全程挂着海外优质节点，只要这个 **Google 账号本身的关联国家/地区（Country Association）为中国大陆等不支持地区**，Google 仍会直接拦截并提示 `not currently available in your location`。
   - **处理方式**：
     - 登录该账号访问 Google 关联国家查询与变更页面：[https://policies.google.com/country-association-form](https://policies.google.com/country-association-form)，查看当前关联国家并按指引提交变更申请；
     - 或**直接更换一个归属地在支持地区的 Google 账号登录**（最快见效）。
2. **核查代理分流规则（别只看浏览器测速节点）**
   - 浏览器测速看到的节点 ≠ `googleapis.com` 实际走的节点。
   - 在代理软件的规则/策略组中，确认 `googleapis.com`、`google.com`、`antigravity.google` 所在策略组选的是支持地区节点。

### 推荐地区建议（账号归属地 & 代理节点通用）

| 推荐等级 | 国家 / 地区 | 推荐理由与说明 |
| :--- | :--- | :--- |
| **首推** | **新加坡（SG）** | 亚洲直连延迟低、响应快，对 Google / AI 服务支持完整，线路与风控整体最均衡省心 |
| **备选 1** | **日本（JP）** | 延迟同样较低、节点资源丰富，日常使用稳定 |
| **备选 2** | **美国（US）** | Google 全系 AI 新功能开放最早最全，适合追新，但物理延迟略高于新加坡/日本 |
| **备选 3** | **中国台湾（TW）** | 低延迟且支持度较好，但需注意挑选干净稳定的节点 |
| **避坑（勿选）** | **中国大陆 / 香港 / 澳门 / 俄罗斯等** | 不在 Google Antigravity 支持区域内，命中即直接报 `ineligible` |

> 💡 **最佳实践**：尽量让 **Google 账号归属地区** 与 **常用代理节点地区保持一致并长期固定**（例如统一选择**新加坡**），避免频繁跨国切换节点，可明显降低触发风控验证的概率。

---

## 3. 出现 `403 PERMISSION_DENIED` / `VALIDATION_REQUIRED`（安全校验）

### 典型现象
页面或后台日志出现 `Verify your account to continue.`（`reason: VALIDATION_REQUIRED`）。

### 解决办法（Windows & macOS 通用）
- 通常由短时间内频繁切换节点、多端异地登录或新环境首次登录触发 Google 安全风控校验。
- 先固定到一个干净稳定的单一地区节点（推荐**新加坡**），按页面或日志提示的验证链接在浏览器中完成一次 Google 账号安全验证，通过后重新登录即可。

---

## 4. 因“反代 / 第三方中转”被封号的官方解封申诉全流程

> ⚠️ **极度重要警告：每个 Google 账号通常仅有【唯一一次】解封申诉机会，望务必珍惜！**
> 申诉解封后若再次触发反代或违规（包括**忘了关闭后台反代守护进程、未撤销旧授权**导致后台自动发请求），**二次封禁通常为永久封停，无法再次解封。**

### 4.1 常见封禁现象与影响范围
- **典型报错**：登录或调用时返回 `403 PERMISSION_DENIED`，提示：
  `This service has been disabled in this account for violation of Terms of Service. Please submit an appeal to continue using this product.`
- **主要原因**：将 Antigravity 登录态 / OAuth Token 接入第三方反代程序、中转套壳工具（如各类本地/云端 Proxy Wrapper、第三方 Agent 桥接反代）充当通用 API 调用，违反服务条款触发自动封禁。
- **影响范围**：此类封禁仅停用 **Antigravity（及关联的 Gemini CLI / Gemini Code Assist）产品权限**，**不会**影响你的 Gmail、Google Drive、相册等 Google 主账号数据。

### 4.2 申诉前必须先彻底清理环境（⚠️ 切勿跳过，否则浪费唯一机会）

在提交申诉**之前**，务必先切断一切反代来源：

1. **彻底停止并卸载所有反代 / 第三方套壳服务**
   - **macOS**：停止并卸载本机所有反代程序及后台自启项（排查 `brew services list`、`~/Library/LaunchAgents/` 下的相关 `.plist` 与第三方反代配置）；如有旧缓存冲突，可按需备份后清理 `~/.gemini`、`~/.antigravity`。
   - **Windows**：打开任务管理器、系统服务（`Win + R` 输入 `services.msc`）及开机启动项，彻底停止并卸载所有反代进程、脚本与第三方套壳客户端；按需备份后清理 `%USERPROFILE%\.gemini`、`%USERPROFILE%\.antigravity`。
   - **云服务器 / Docker**：如果曾将账号凭证部署到 VPS、Docker 容器或共享反代池，**必须立即停机并删除所有凭证文件**。
2. **撤销所有可疑第三方 OAuth 授权**
   - 使用被封账号打开 Google 第三方应用权限管理页：[https://myaccount.google.com/permissions](https://myaccount.google.com/permissions)
   - 将所有非官方、陌生或此前用于反代/中转的第三方应用权限**全部撤销（移除访问权限）**，防止残留 Token 在后台继续触发风控。

### 4.3 提交官方申诉表单

1. 在浏览器中登录**被封的那个个人 Google 账号**（保持干净稳定的支持地区节点，推荐**新加坡**）。
2. 打开 Google 官方 Antigravity / Gemini 服务条款申诉表单：
   - **个人账号官方申诉网址**：[https://forms.gle/hGzM9MEUv2azZsrb9](https://forms.gle/hGzM9MEUv2azZsrb9)
   - *(也可直接点击 Antigravity 报错界面自带的申诉入口；若为企业 Google Workspace / Google Cloud / Gemini Enterprise 账号，请直接联系 Google Cloud Support，不走此个人表单。)*
3. 如实填写表单信息并提交。
   - **只提交一次即可！** 切勿重复刷表提交，重复提交不会加快进度，反而可能拖慢审核队列。

### 4.4 审核等待与解封后红线
- **审核周期**：常规需要 **48～72 小时**（队列积压时可能略久）。
- **静默解封机制**：Google **通常不会发送“申诉通过”确认邮件**；等待 48～72 小时后，直接打开**官方 Antigravity 客户端**重新登录即可确认是否已恢复。
- **珍惜唯一机会，杜绝二次封禁**：
  - 解封后**仅使用官方客户端 / 官方 IDE 插件 / 官方 CLI**，彻底停止一切反代、中转套壳与共享 Token 行为。
  - 若确实需要在第三方工具或自建脚本中调用 Gemini 模型，请使用正规的 **Google AI Studio**（[https://aistudio.google.com](https://aistudio.google.com)）或 **Vertex AI** API Key，切勿拿 Antigravity 登录态做反代。

---

## 5. 全场景问题速查表

| 报错特征 / 场景 | 真实原因 | 一句话处理方向 |
| :--- | :--- | :--- |
| **`EOF`** / `connection reset` | 启动早于代理未继承环境变量，或 `ALL_PROXY=socks5` 冲突 | 确认代理就绪后**彻底退出**（macOS `Cmd+Q` / Windows 托盘退出）再重开；关闭开机自启 |
| **`not currently available in your location`** / `ineligible` | **Google 账号归属地不支持（如中国）**，或分流走到香港等不支持节点 | 更换/修改为支持地区账号（**首推新加坡**，备选日/美/台），并核查 `googleapis.com` 分流节点 |
| **`403`** / **`VALIDATION_REQUIRED`** | Google 账号触发安全校验 | 固定单一干净节点（推荐新加坡），在浏览器完成一次安全验证后重试 |
| **`disabled ... violation of Terms of Service`**（反代封号） | 使用第三方反代/套壳违反服务条款 | 先**停反代 + 撤授权**（[myaccount.google.com/permissions](https://myaccount.google.com/permissions)），再通过 [forms.gle/hGzM9MEUv2azZsrb9](https://forms.gle/hGzM9MEUv2azZsrb9) 提交**唯一一次**申诉，静候 48～72 小时 |
