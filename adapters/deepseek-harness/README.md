# dsh-plugin-hakimi-studio — DeepSeek Harness 哈基米监工与模型标识插件

面向 **[DeepSeek Harness (`dsh`)](https://github.com/deepseek-ai/deepseek-harness)** 的官方原生 Cordis UI 插件（**零改包、零签名风险、支持 Web UI & 官方桌面端、跨 macOS / Windows / Linux**）。

## 核心特性

1. **原生 `conversation.chat.turnTail` 活体模型标识**：
   - 自动读取 `dsh` 原生每轮 `tokenUsage.routes`、工具调用结果、重试与报错节点、以及子 Agent / CLI 跨模型调度，在每轮任务完成下方挂载精致的模型微标（DeepSeek 鲸鱼电光蓝、Claude 星芒、Gemini 四角星、OpenAI/Codex 六角标），一眼看清**谁干了什么事、谁接力了谁、有没有报错**。
2. **原生 `shell.overlay` 120Hz 哈基米丝滑跃迁监工**：
   - 哈基米蹲在 DeepSeek Harness 输入框上沿巡逻，代码生成时加速狂飙；
   - **谁干不好 → 啪啪两巴掌**：模型报错、反复重试、或你吐槽不满意时，哈基米直接以二次贝塞尔抛物线跳到对应模型徽章前起手双连巴掌，被打徽章后仰泛红并顶起晕眩星星 `💫`；
   - **谁偷懒 → 咚咚敲打催更**：任务运行中卡壳超过 15 秒无新进度时，哈基米跳上去咚咚敲醒，徽章受惊冒冷汗 `💦`；
   - **随时手动点名**：悬停/点击任意主模型或子模型徽章可随时派哈基米「👋 打两巴掌 / 🔨 敲打 / ✨ 夸夸」；右键哈基米还可打开试玩菜单。
3. **100% HMR 热重载安全**：遵循 Cordis `ctx.effect` 资源回收规范，在插件管理页启停或重载不残留任何 DOM 或定时器。

## 一键安装（零改包）

### 方式一：通过 `dsh plugin` 从本地路径安装（推荐）

```bash
# 先在主仓库打包生成 adapters/deepseek-harness/client.js（仓库内已预置最新产物）
python3 theme/build_pack.py

# 一键安装到 DeepSeek Harness 的 web profile
dsh plugin --profile web add ./adapters/deepseek-harness

# 启动 Web UI（默认 http://127.0.0.1:3080）
dsh web
```

### 方式二：通过临时 `--patch` 快速体验（不改现有配置）

```bash
# 确认 adapters/deepseek-harness 已加入 profile 后直接启动
dsh --profile web --port 3080
```

### 卸载

```bash
dsh plugin --profile web remove dsh-plugin-hakimi-studio
```
