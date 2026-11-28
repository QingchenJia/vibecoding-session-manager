<div align="center">

<a href="#top" id="top"></a>

<img src="assets/banner.svg" alt="VibeCoding Session Manager" width="100%" />

<br />
<br />

<!-- 语言切换 -->
<p>
  <a href="README.md"><img src="https://img.shields.io/badge/语言-简体中文-FF6B6B?style=for-the-badge" alt="简体中文" /></a>
  <a href="README.en.md"><img src="https://img.shields.io/badge/Language-English-4ECDC4?style=for-the-badge" alt="English" /></a>
</p>

<!-- 核心徽章 -->
<p>
  <img src="https://img.shields.io/badge/Version-0.1.0-7C5CFF?style=flat-square&logo=semanticrelease&logoColor=white" alt="Version" />
  <img src="https://img.shields.io/badge/Node.js-%3E%3D18-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js >= 18" />
  <img src="https://img.shields.io/badge/TypeScript-5.4+-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/CLI-vibe-F97316?style=flat-square&logo=gnubash&logoColor=white" alt="CLI vibe" />
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-00B8D4?style=flat-square" alt="Cross Platform" />
  <img src="https://img.shields.io/badge/License-MIT-10A37F?style=flat-square" alt="MIT License" />
</p>

<!-- 支持的代理色标 -->
<p>
  <img src="https://img.shields.io/badge/Claude_Code-CC7832?style=for-the-badge&logo=anthropic&logoColor=white" alt="Claude Code" />
  <img src="https://img.shields.io/badge/Codex_(CLI_%26_Desktop)-10A37F?style=for-the-badge&logo=openai&logoColor=white" alt="Codex" />
  <img src="https://img.shields.io/badge/Antigravity-FF4D8D?style=for-the-badge&logo=google&logoColor=white" alt="Antigravity" />
  <img src="https://img.shields.io/badge/GitHub_Copilot-00B8D4?style=for-the-badge&logo=githubcopilot&logoColor=white" alt="GitHub Copilot" />
  <img src="https://img.shields.io/badge/Reasonix-7C5CFF?style=for-the-badge&logo=sparkles&logoColor=white" alt="Reasonix" />
  <img src="https://img.shields.io/badge/OpenCode-F97316?style=for-the-badge&logo=terminal&logoColor=white" alt="OpenCode" />
  <img src="https://img.shields.io/badge/Gemini_CLI-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Gemini CLI" />
</p>

<p>
  <strong>面向桌面端与 CLI AI 编程代理的全平台会话与技能资产中枢</strong><br />
  深度适配 <strong>Antigravity</strong> 与 <strong>Codex 桌面端</strong>，支持孤儿工作区清理、多媒体/检查点体积拆解及 7 大代理跨平台技能同步。
</p>

<!-- 快速导航 -->
<p>
  <a href="#-核心特性">✨ 核心特性</a> •
  <a href="#-快速安装">🚀 快速安装</a> •
  <a href="#-shell-命令补全">⌨️ 命令补全</a> •
  <a href="#-会话命令">💬 会话命令</a> •
  <a href="#-技能命令">🧩 技能命令</a> •
  <a href="#-支持的代理">🤖 支持的代理</a> •
  <a href="#-项目架构">🏗️ 项目架构</a> •
  <a href="#-本地开发">🛠️ 本地开发</a>
</p>

</div>

---

## 💡 为什么需要它

> [!IMPORTANT]
> 随着开发者逐渐转向 **Antigravity**、**Codex Desktop** 等桌面端综合 Agent 软件，磁盘占用痛点比纯 CLI 时代更加突出：会话不仅包含对话记录与 SQLite 数据库，还会不断累积**截图、浏览器录屏、生成图片、步骤快照与检查点**，长期使用极易膨胀至数百 MB 乃至 GB 级；即使本地项目文件夹早已删除，全局存储里的**孤儿工作区数据**依然驻留磁盘。与此同时，个人技能分散在不同代理各自的目录中，只能手动复制。
>
> **VibeCoding Session Manager (`vibe`)** 为桌面端与 CLI AI 编程代理提供了统一、彩色、高效的资产管理界面。

---

## ✨ 核心特性

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🖥️ 桌面端 + CLI 全平台覆盖</h3>
      深度支持 <strong>Antigravity</strong> 与 <strong>Codex 桌面端</strong>（轨迹数据库、媒体资产、归档会话与本地目录表），同时兼容 Claude Code、Copilot、Reasonix、OpenCode 与 Gemini CLI。
    </td>
    <td width="50%" valign="top">
      <h3>🧹 孤儿工作区智能检测与清理</h3>
      自动识别本地项目文件夹已删除但仍滞留在全局存储中的孤儿会话，通过 <code>vibe list --orphan</code>、<code>vibe doctor</code> 与 <code>vibe prune --orphan</code> 一键精准释放空间。
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🖼️ 多媒体与检查点体积拆解</h3>
      针对 GUI 代理细化分析 <strong>对话文本/DB（Transcript）</strong>、<strong>多媒体/截图录屏（Media）</strong> 与 <strong>检查点/步骤快照（Checkpoints）</strong> 三维空间占比，在终端与 Web 仪表盘直观呈现。
    </td>
    <td width="50%" valign="top">
      <h3>📊 深色主题 Web 统计仪表盘</h3>
      内置 <code>vibe stats</code> 本地仪表盘，展示代理品牌色卡片、三维存储占比进度条、孤儿工作区告警、Codex 实时配额与可排序 Token 用量表。
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🔍 全文搜索与深度检视</h3>
      支持跨代理多关键词 AND 全文检索并高亮摘要（含 Antigravity 转录与 FTS5 索引）；<code>vibe inspect</code> 展示完整消息预览与统一的 5 维 Token 明细。
    </td>
    <td width="50%" valign="top">
      <h3>🧩 跨代理技能同步与智能补全</h3>
      集中展示个人技能矩阵并支持一键 <code>register</code> / <code>deregister</code> / <code>diff</code>；原生支持 Bash / Zsh / Fish / PowerShell 动态前缀 Tab 补全。
    </td>
  </tr>
</table>

---

## 🚀 快速安装

```bash
git clone https://github.com/QingchenJia/vibecoding-session-manager.git
cd vibecoding-session-manager
npm install -g .
```

> [!TIP]
> **环境要求：** Node.js `>= 18`
>
> 执行 `npm install -g .` 会从当前目录全局安装该软件包，并自动完成以下操作：
> 1. 通过 `prepare` 脚本运行 `tsc`，自动编译 TypeScript
> 2. 在 npm 全局可执行文件目录（通常已加入 `PATH`）中创建 `vibe` / `vibe.cmd` 启动脚本
> 3. **无需手动配置环境变量**，安装完成后即可在任意终端、任意目录直接使用 `vibe` 命令

---

## ⚡ 命令速查表

| 分类 | 命令 | 说明 |
|:---:|---|---|
| **会话** | `vibe list` | 按代理色彩分组列出全部会话（支持 `--agent`、`--orphan`、`--json`） |
| **会话** | `vibe delete` | 交互式复选框多选删除会话，标注孤儿状态并实时统计释放空间 |
| **会话** | `vibe delete-id <id> -a <agent>` | 按指定 ID 精确删除单个会话及其关联媒体/快照 |
| **清理** | `vibe prune -d <days> / --orphan` | 清理超过 N 天的旧会话，或一键清理本地项目已删除的**孤儿工作区会话** |
| **分析** | `vibe stats` | 启动深色主题本地 Web 仪表盘（含三维存储占比、孤儿统计、配额与 Token） |
| **分析** | `vibe inspect <id> -a <agent>` | 深度解析会话工作区状态、三维体积进度条、消息预览与 Token 明细 |
| **检索** | `vibe search "<query>"` | 跨代理全文搜索用户消息并高亮匹配片段 |
| **诊断** | `vibe doctor` | 巡检路径、权限、孤儿工作区、孤立媒体/Brain 目录与存储结构 |
| **技能** | `vibe skills` | 以矩阵表格展示所有个人技能在 7 大代理中的注册状态 |
| **技能** | `vibe skills register / deregister` | 在不同代理间一键复制注册或移除技能 |
| **技能** | `vibe skills inspect / diff` | 查看技能详情或对比两个代理中的技能差异 |
| **补全** | `vibe completion install` | 自动检测当前 Shell 并一步安装 Tab 补全 |

---

## ⌨️ Shell 命令补全

支持对**命令、代理、选项（含 `--orphan`）、技能名称及会话 ID** 进行前缀匹配的 Tab 补全。

### 一键自动安装（推荐）

```bash
vibe completion install
```

### 生成指定 Shell 补全脚本

```bash
vibe completion bash        # Bash
vibe completion zsh         # Zsh
vibe completion fish        # Fish
vibe completion powershell  # PowerShell
```

<details>
<summary><b>📖 展开查看各 Shell 手动安装步骤</b></summary>

<br />

```bash
# Bash
vibe completion bash > ~/.local/share/bash-completion/completions/vibe
source ~/.local/share/bash-completion/completions/vibe

# Zsh
vibe completion zsh > ~/.zfunc/_vibe
# 确保 ~/.zfunc 位于 fpath 中（可添加到 ~/.zshrc）：
#   fpath=(~/.zfunc $fpath)

# Fish
vibe completion fish > ~/.config/fish/completions/vibe.fish

# PowerShell
vibe completion powershell >> $PROFILE
```

> 重启 Shell 或重新加载对应配置文件即可启用补全。

</details>

### 补全效果示例

补全采用**前缀匹配**，只显示与已输入内容匹配的结果：

| 输入 | Tab 补全结果 |
|---|---|
| `vibe l` | `list` |
| `vibe d` | `delete`、`delete-id`、`doctor` |
| `vibe list --` | `--agent`、`--orphan`、`--json`、`--help` |
| `vibe prune --or` | `--orphan` |
| `vibe list -a a` | `antigravity` |
| `vibe list -a c` | `claude`、`copilot`、`codex` |
| `vibe list -a g` | `gemini` |
| `vibe list -a o` | `opencode` |
| `vibe list -a r` | `reasonix` |
| `vibe skills r` | `register` |
| `vibe inspect bd` | `bd378032-fef2-...`（会话 ID） |
| `vibe completion b` | `bash` |

---

## 🏷️ 代理短名称

所有命令均使用以下短名称引用代理（随时运行 `vibe --help` 亦可查看）：

| 短名称 | 代理 | 形态 | 品牌色 |
|:---:|---|:---:|:---:|
| `claude` | **Claude Code** | CLI | ![#CC7832](https://img.shields.io/badge/Claude_Code-CC7832?style=flat-square) |
| `codex` | **Codex (OpenAI)** | Desktop + CLI + VS Code | ![#10A37F](https://img.shields.io/badge/Codex-10A37F?style=flat-square) |
| `antigravity` | **Antigravity** | Desktop Agent IDE | ![#FF4D8D](https://img.shields.io/badge/Antigravity-FF4D8D?style=flat-square) |
| `copilot` | **GitHub Copilot** | Desktop IDE | ![#00B8D4](https://img.shields.io/badge/Copilot-00B8D4?style=flat-square) |
| `reasonix` | **Reasonix** | CLI | ![#7C5CFF](https://img.shields.io/badge/Reasonix-7C5CFF?style=flat-square) |
| `opencode` | **OpenCode** | CLI | ![#F97316](https://img.shields.io/badge/OpenCode-F97316?style=flat-square) |
| `gemini` | **Gemini CLI** | CLI | ![#4285F4](https://img.shields.io/badge/Gemini_CLI-4285F4?style=flat-square) |

---

## 💬 会话命令

### 📋 `vibe list` —— 按代理分组列出会话与体积构成

```bash
vibe list                        # 显示所有代理会话（含三维存储摘要与孤儿标记）
vibe list --agent antigravity    # 仅显示 Antigravity 桌面端会话
vibe list --agent codex          # 仅显示 Codex（桌面端 + CLI）会话
vibe list --orphan               # 仅筛选本地项目文件夹已被删除的孤儿工作区会话
vibe list --json                 # 输出机器可读的 JSON（含 storageBreakdown 与 workspacePath）
```

输出会按代理品牌色分组，展示每个会话的 **ID**、**项目/对话标题**、**最后活动时间**、**总大小**以及 `⚠ orphan` 孤儿工作区标识；当存在多媒体或检查点数据时，底部汇总行会自动展示 `(Text · Media · Checkpoints)` 空间拆解。

---

### 🗑️ `vibe delete` —— 交互式删除会话

四步交互流程：
1. **选择代理** —— 从列表中选择目标代理（显示会话数、总占用及孤儿数量）
2. **多选会话** —— 复选框自由勾选（空格切换、输入文字筛选、回车确认，孤儿会话带 `[orphan]` 提示）
3. **确认操作** —— 汇总显示待删除数量及预计释放的总磁盘空间
4. **执行删除** —— 连同关联的数据库记录、截图媒体与检查点目录一并清理

```bash
vibe delete                          # 在所有代理中交互式多选
vibe delete --agent antigravity      # 先筛选 Antigravity，再交互选择
vibe delete --all --agent codex      # 删除全部 Codex 会话（需确认）
vibe delete --all                    # 删除全部代理的全部会话（需确认）
```

> [!CAUTION]
> `--all` 会批量删除匹配范围内的全部会话及关联媒体资产且不可恢复；执行前请仔细核对确认提示中的数量与空间统计。

---

### 🎯 `vibe delete-id` —— 按 ID 删除指定会话

```bash
vibe delete-id <session-id> -a antigravity
vibe delete-id <session-id> -a codex
```

---

### 🧹 `vibe prune` —— 按天数或孤儿工作区批量清理

```bash
vibe prune -d 30                         # 删除 30 天及更久未活动的会话
vibe prune --orphan                      # 清理所有本地项目目录已删除的孤儿会话
vibe prune --orphan -a antigravity       # 仅清理 Antigravity 的孤儿工作区会话
vibe prune --orphan -d 14 --dry-run      # 预览 14 天前且项目目录已不存在的孤儿会话
```

预览列表会清晰打印每条孤儿会话缺失的本地工作区路径（`[missing: <path>]`）及可回收的 `Text / Media / Checkpoints` 明细。

---

### 📊 `vibe stats` —— 会话统计与体积分析 Web 仪表盘

```bash
vibe stats                # 使用随机端口启动仪表盘
vibe stats --port 3000    # 指定端口
```

启动本地 Web 服务器并打开深色主题响应式仪表盘（Claude Code 橙色、Copilot 青色、Codex 绿色、Antigravity 霓虹粉、Reasonix 紫色、OpenCode 橙色、Gemini 蓝色）：

- 🃏 **概览卡片与三维存储条** —— 展示每个代理的会话数、总存储，以及 **Text（蓝）/ Media（紫）/ Checkpoints（琥珀）** 彩色分段占比条
- ⚠️ **孤儿工作区统计** —— 自动在代理卡片与会话列表中醒目标注指向已删除本地目录的孤儿会话数量与可回收空间
- 👤 **账户与实时配额** —— 自动检测本地认证套餐信息，并针对 Codex 实时显示 **5 小时**和 **1 周**窗口的剩余配额进度条（30 秒缓存保护）
- 🪙 **Token 用量与详情弹窗** —— 点击代理卡片查看可排序会话表；点击任意会话行即可在弹窗中查看工作区路径、三维存储占比条、Token 明细及消息预览

---

### 🔬 `vibe inspect` —— 查看会话详情与存储拆解

```bash
vibe inspect <session-id> -a antigravity # Antigravity：工作区状态 + 三维体积条 + 转录与 Token 解析
vibe inspect <session-id> -a codex       # Codex 桌面端/CLI：SQLite + Rollout + 桌面端媒体资产列表
vibe inspect <session-id> -a claude      # Claude Code：完整解析 JSONL 并预览
vibe inspect <session-id> -a copilot     # Copilot：记录摘要及文件路径
vibe inspect <session-id> -a reasonix    # Reasonix：events JSONL 摘要
vibe inspect <session-id> -a opencode    # OpenCode：SQLite/JSON 存储摘要
vibe inspect <session-id> -a gemini      # Gemini CLI：JSON 对话/检查点摘要
```

展示项目名称、会话 ID、**本地工作区路径（含孤儿缺失告警）**、最后活动时间、总大小、**Storage Breakdown 可视化进度条（`Transcript/DB` · `Media/Assets` · `Checkpoints`）**、首末条用户消息、消息总数、统一 5 维 Token 用量及关联原始文件列表。

#### 🪙 统一 Token 用量字段

| 字段 | 说明 |
|---|---|
| `Input` | 未由缓存提供的输入 Token |
| `Cache Hit` | 来自提示词缓存的 Token（如 `cache_read_input_tokens` / `cached_input_tokens` / `cache_read_tokens`） |
| `Cache Create` | 用于创建提示词缓存的 Token |
| `Output` | 输出 Token |
| `Total` | 上述所有字段之和 |

<details>
<summary><b>📐 展开查看各代理 Token 提取机制详情</b></summary>

<br />

- **Antigravity** —— 从 `brain/<id>/.system_generated/logs/transcript.jsonl` 的 `PLANNER_RESPONSE` 条目中提取 `input_tokens`、`cache_read_tokens`、`cache_creation_tokens` 与 `output_tokens` 并汇总。
- **Codex（Desktop & CLI）** —— 从 rollout JSONL 的 `token_count` 事件提取累计 `input_tokens`、`cached_input_tokens`（计入 `Cache Hit`，自动从 `Input` 中扣除缓存部分避免重复计算）及 `output_tokens`；若 rollout 不可用，则回退到 `state_5.sqlite` 的 `tokens_used`。
- **Claude Code** —— 从 JSONL 会话文件中 assistant 条目的 `message.usage` 提取，并对连续相同用量的流式分块自动去重。
- **Copilot** —— 从 VS Code `chatSessions` JSONL 的 `completionTokens` 提取输出 Token。
- **Reasonix / OpenCode / Gemini CLI** —— 从各自 SQLite 会话表列或 JSON/JSONL 中的 `usage` / `tokenUsage` 字段提取。

</details>

---

### 🔍 `vibe search` —— 跨代理全文搜索会话内容

```bash
vibe search "docker compose"                # 搜索所有桌面端与 CLI 代理
vibe search "OAuth" --agent antigravity     # 仅搜索 Antigravity（转录日志 + FTS5 索引）
vibe search "PostgreSQL" --agent codex      # 仅搜索 Codex 桌面端与 CLI
vibe search "API" --since 30 --limit 5      # 搜索最近 30 天，最多显示 5 个会话
```

---

### 🩺 `vibe doctor` —— 全平台健康检查与孤儿诊断

```bash
vibe doctor
```

除常规路径、SQLite 可读性与文件权限检查外，重点针对桌面端 Agent 提供深度诊断：
- **孤儿工作区告警**：统计 Antigravity（`workspace_uris`）与 Codex 桌面端（`threads.cwd`）中指向已删除本地目录的会话数量与占用体积，并提示一键清理命令
- **三维存储概览**：直接输出 `Text · Media · Checkpoints` 空间分布
- **孤立文件巡检**：检测无对应轨迹库的 `brain/<id>` 目录、Codex 孤立 `generated_images/<id>` 媒体目录、孤立 rollout 文件、空会话文件及损坏 JSONL 行

---

## 🧩 技能命令

`vibe skills` 提供跨桌面端与 CLI 代理的个人技能统一矩阵与一键同步（自动排除内置系统技能）：

```bash
vibe skills                                                        # 查看全部个人技能注册矩阵
vibe skills --json                                                 # 输出 JSON
vibe skills register my-skill --to antigravity                     # 自动发现来源并注册到 Antigravity
vibe skills register my-skill --to codex --from antigravity        # 从 Antigravity 同步技能到 Codex
vibe skills deregister my-skill --from claude                      # 从指定代理移除技能
vibe skills inspect my-skill                                       # 查看技能详情与各代理文件列表
vibe skills diff my-skill antigravity codex                        # 对比两个代理中的 SKILL.md 与文件差异
```

---

## 🤖 支持的代理

| 代理 | 会话、媒体与检查点存储位置 | 技能目录 |
|---|---|---|
| ![Claude Code](https://img.shields.io/badge/Claude_Code-CC7832?style=flat-square&logo=anthropic&logoColor=white) | `~/.claude/projects/<encoded>/*.jsonl` | `~/.claude/skills/` |
| ![Codex](https://img.shields.io/badge/Codex_(Desktop_%26_CLI)-10A37F?style=flat-square&logo=openai&logoColor=white) | `~/.codex/state_5.sqlite`、`sqlite/codex.db`、`thread_history_1.sqlite`、`sessions/`、`archived_sessions/`、`generated_images/`、`browser/`、`computer-use/` | `~/.codex/skills/`（系统技能位于 `.system/`） |
| ![Antigravity](https://img.shields.io/badge/Antigravity-FF4D8D?style=flat-square&logo=google&logoColor=white) | `~/.gemini/antigravity/conversation_summaries.db`、`conversations/*.db`、`brain/<id>/`（转录、截图录屏、步骤快照与 Artifacts）、`annotations/` | `~/.gemini/config/skills/` |
| ![Copilot](https://img.shields.io/badge/GitHub_Copilot-00B8D4?style=flat-square&logo=githubcopilot&logoColor=white) | `<appData>/Code/User/workspaceStorage/<hash>/` + transcripts | `~/.copilot/skills/` |
| ![Reasonix](https://img.shields.io/badge/Reasonix-7C5CFF?style=flat-square&logo=sparkles&logoColor=white) | `~/.reasonix/session-state/`、`~/.reasonix/sessions/`、项目内 `.reasonix/` JSONL | `~/.reasonix/skills/` |
| ![OpenCode](https://img.shields.io/badge/OpenCode-F97316?style=flat-square&logo=terminal&logoColor=white) | `~/.local/share/opencode/opencode.db`、`opencode-*.db` 及 `project/*/storage/session/` | `~/.config/opencode/skills/` |
| ![Gemini CLI](https://img.shields.io/badge/Gemini_CLI-4285F4?style=flat-square&logo=googlegemini&logoColor=white) | `~/.gemini/tmp/<project_hash>/chats/*.json` 及检查点 JSON 文件 | `~/.gemini/skills/` |

> [!NOTE]
> 如果机器上未安装某个代理，其扫描器会直接返回空结果，不会报错。同时支持通过环境变量 `ANTIGRAVITY_DATA_DIR`、`ANTIGRAVITY_CONFIG_DIR`、`CODEX_HOME`、`OPENCODE_DATA_DIR` 自定义数据目录。

<details>
<summary><b>📚 展开查看 Antigravity 与 Codex 桌面端存储及删除细节说明</b></summary>

<br />

- **Antigravity（桌面端 Agent IDE）**
  - **发现与工作区解析**：联合扫描 `conversation_summaries.db`（解析 `workspace_uris` 中的 `file://` URI 还原本地项目路径并检测目录是否仍存在）、`conversations/<id>.db` 轨迹库以及 `brain/<id>/` 产物目录。
  - **三维体积分类**：`conversations/<id>.db*`、`annotations/<id>.pbtxt` 与 `.system_generated/logs/*` 计入 **Transcript/DB**；`.user_uploaded/`、`browser_sandbox/` 及所有图片/音视频/PDF 计入 **Media/Assets**；`.system_generated/steps/`、Markdown Artifacts 与 `scratch/` 计入 **Checkpoints**。
  - **彻底删除**：同步移除 `conversations/<id>.db*`、`brain/<id>/`、`annotations/<id>.pbtxt` 以及 `conversation_summaries.db`（含 `conversations_fts` 全文索引）中的对应记录。

- **Codex（Desktop + CLI + VS Code）**
  - **发现与工作区解析**：优先读取 `state_5.sqlite` 的 `threads` 表（识别 `originator: "Codex Desktop"` / `"codex_work_desktop"` 及本地 `cwd` 路径存活性）与桌面端 `sqlite/codex.db` 的 `local_thread_catalog`（自动区分 `local` 与远程 `ssh/wsl` 主机，避免误判远程路径为本地孤儿），并兼容 `session_index.jsonl`、`sessions/` 与 `archived_sessions/`。
  - **三维体积分类**：活跃 rollout JSONL 与主状态/日志库分摊计入 **Transcript/DB**；`generated_images/<id>/`、`attachments/<id>/`、`browser/sessions/<id>*` 与 `computer-use/sessions/<id>*` 计入 **Media/Assets**；`archived_sessions/` 快照及 `thread_history_1.sqlite` / `sqlite/codex.db` 时间线账本分摊计入 **Checkpoints**。
  - **彻底删除**：一站式清理 `state_5.sqlite`、`logs_2.sqlite`、`thread_history_1.sqlite`、`sqlite/codex.db`、`session_index.jsonl`、活跃/归档 rollout 文件，以及该会话对应的 `generated_images`、`attachments`、`browser` 和 `computer-use` 资产。

</details>

---

## 🏗️ 项目架构

### 架构总览

```mermaid
flowchart LR
    CLI["🖥️ CLI (vibe)"] --> SR["📦 ScannerRegistry"]
    CLI --> SK["🧩 SkillRegistry"]
    CLI --> WEB["📊 Web Dashboard"]
    CLI --> TOOLS["🔍 Search & 🩺 Doctor"]

    SR --> C1["Claude Code Scanner"]
    SR --> C2["Codex Desktop & CLI Scanner"]
    SR --> C7["Antigravity Scanner"]
    SR --> C3["Copilot Scanner"]
    SR --> C4["Reasonix Scanner"]
    SR --> C5["OpenCode Scanner"]
    SR --> C6["Gemini CLI Scanner"]

    style CLI fill:#1e293b,stroke:#38bdf8,stroke-width:2px,color:#f8fafc
    style SR fill:#312e81,stroke:#818cf8,stroke-width:2px,color:#f8fafc
    style SK fill:#312e81,stroke:#a78bfa,stroke-width:2px,color:#f8fafc
    style WEB fill:#0f766e,stroke:#2dd4bf,stroke-width:2px,color:#f8fafc
    style TOOLS fill:#334155,stroke:#94a3b8,stroke-width:2px,color:#f8fafc

    style C1 fill:#CC7832,stroke:#fdba74,color:#ffffff
    style C2 fill:#10A37F,stroke:#6ee7b7,color:#ffffff
    style C7 fill:#FF4D8D,stroke:#fbcfe8,color:#ffffff
    style C3 fill:#00B8D4,stroke:#67e8f9,color:#ffffff
    style C4 fill:#7C5CFF,stroke:#c4b5fd,color:#ffffff
    style C5 fill:#F97316,stroke:#fed7aa,color:#ffffff
    style C6 fill:#4285F4,stroke:#93c5fd,color:#ffffff
```

- **会话与资产扫描层** —— 每个代理实现统一的 `IScanner` 接口，桌面端扫描器额外填充 `workspacePath`、`isOrphanWorkspace` 与 `storageBreakdown`（`transcriptBytes` / `mediaBytes` / `checkpointBytes`），由 `ScannerRegistry` 统一聚合调度。
- **技能同步层** —— `SkillRegistry` 跨 7 大代理扫描个人技能目录（含 Antigravity `~/.gemini/config/skills/` 与 Codex `~/.codex/skills/`），支持注册、注销、检视与差异比对。

<details>
<summary><b>📁 展开查看完整源码目录树</b></summary>

<br />

```text
src/
├── index.ts                      # CLI 入口（commander，含 --orphan 筛选与清理）
├── types.ts                      # 共享类型（Session、StorageBreakdown、AgentType 等）
├── completion.ts                 # Shell 补全脚本及动态前缀补全处理
├── utils/
│   ├── platform.ts               # 跨平台路径检测（Windows/macOS/Linux）
│   └── formatters.ts             # 时间、字节及路径格式化
├── scanners/
│   ├── base-scanner.ts           # 抽象扫描器（文件统计、file:// URI 解码与孤儿工作区检测）
│   ├── antigravity-scanner.ts    # Antigravity 桌面端会话、媒体/检查点拆解与清理
│   ├── codex-scanner.ts          # Codex 桌面端 & CLI 会话、媒体资产、目录表与清理
│   ├── claude-code-scanner.ts    # Claude Code 会话发现与删除
│   ├── copilot-scanner.ts        # GitHub Copilot 会话发现与删除
│   ├── reasonix-scanner.ts       # Reasonix 会话发现与删除
│   ├── opencode-scanner.ts       # OpenCode 会话发现与删除
│   ├── gemini-scanner.ts         # Gemini CLI 会话发现与删除
│   └── registry.ts               # 调度所有代理扫描器的注册表
├── skills/
│   ├── skill-registry.ts         # 跨 7 大代理技能发现、注册、注销、详情及比较
│   └── display.ts                # 技能矩阵表格、详情与 Diff 输出
├── search/
│   ├── search.ts                 # 跨代理全文搜索（含 Antigravity 转录与 FTS5 检索）
│   └── display.ts                # 带关键词高亮的搜索结果展示
├── doctor/
│   ├── doctor.ts                 # 健康检查、孤儿工作区统计与孤立媒体/Brain 检测
│   └── display.ts                # 健康检查结果展示
├── ui/
│   ├── display.ts                # 终端色彩分组、三维存储汇总与孤儿标记
│   ├── inspect.ts                # 会话详情与三维存储占比条展示
│   └── interactive.ts            # 交互式多选删除界面
└── web/
    ├── server.ts                 # 本地 HTTP 服务器与实时统计 API
    ├── html.ts                   # 深色主题 Web 仪表盘（含三维存储占比条与孤儿徽章）
    └── quota.ts                  # 账户套餐检测及实时配额获取
```

</details>

---

## 🛠️ 本地开发

```bash
npm run dev     # 使用 tsx 运行，无需预先编译
npm run build   # 将 TypeScript 编译到 dist/
npm run check   # 仅做类型检查，不生成文件
npm test        # 通过 tsx 运行全部单元测试套件
```

---

<div align="center">

Made with ❤️ for AI-assisted developers · Licensed under **MIT**

<a href="#top">⬆️ 返回顶部</a>

</div>
