<div align="center">

<a href="#top" id="top"></a>

<img src="assets/banner.svg" alt="VibeCoding Session Manager" width="100%" />

<br />
<br />

<!-- Language Switcher -->
<p>
  <a href="README.md"><img src="https://img.shields.io/badge/语言-简体中文-FF6B6B?style=for-the-badge" alt="简体中文" /></a>
  <a href="README.en.md"><img src="https://img.shields.io/badge/Language-English-4ECDC4?style=for-the-badge" alt="English" /></a>
</p>

<!-- Core Badges -->
<p>
  <img src="https://img.shields.io/badge/Version-0.1.0-7C5CFF?style=flat-square&logo=semanticrelease&logoColor=white" alt="Version" />
  <img src="https://img.shields.io/badge/Node.js-%3E%3D18-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js >= 18" />
  <img src="https://img.shields.io/badge/TypeScript-5.4+-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/CLI-vibe-F97316?style=flat-square&logo=gnubash&logoColor=white" alt="CLI vibe" />
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-00B8D4?style=flat-square" alt="Cross Platform" />
  <img src="https://img.shields.io/badge/License-MIT-10A37F?style=flat-square" alt="MIT License" />
</p>

<!-- Supported Agent Badges -->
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
  <strong>Unified Asset Hub for Desktop &amp; CLI AI Coding Agents</strong><br />
  First-class support for <strong>Antigravity</strong> and <strong>Codex Desktop</strong> — with orphan workspace cleanup, media/checkpoint storage breakdown, and cross-agent skill sync across 7 AI coding agents.
</p>

<!-- Quick Navigation -->
<p>
  <a href="#-highlights">✨ Highlights</a> •
  <a href="#-installation">🚀 Installation</a> •
  <a href="#-shell-completion">⌨️ Completion</a> •
  <a href="#-session-commands">💬 Sessions</a> •
  <a href="#-skill-commands">🧩 Skills</a> •
  <a href="#-supported-agents">🤖 Agents</a> •
  <a href="#-architecture">🏗️ Architecture</a> •
  <a href="#-development">🛠️ Development</a>
</p>

</div>

---

## 💡 Motivation

> [!IMPORTANT]
> As AI-assisted coding shifts toward comprehensive desktop Agent IDEs and apps like **Antigravity** and **Codex Desktop**, disk bloat grows far beyond plain text logs. Desktop agents accumulate **SQLite databases, screenshots, browser recordings, generated images, step snapshots, and checkpoints** — easily reaching hundreds of megabytes or gigabytes. Worse yet, when you delete a local project folder, its **orphaned workspace sessions and media** remain behind in global app storage forever. Meanwhile, personal skills stay siloed inside agent-specific folders.
>
> **VibeCoding Session Manager (`vibe`)** gives you a unified, colorful interface to inspect, search, clean up, and sync across both Desktop and CLI agents.

---

## ✨ Highlights

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🖥️ Desktop + CLI Agent Coverage</h3>
      Deep native support for <strong>Antigravity</strong> and <strong>Codex Desktop</strong> (trajectory DBs, media folders, archived rollouts, and desktop catalogs) alongside Claude Code, Copilot, Reasonix, OpenCode, and Gemini CLI.
    </td>
    <td width="50%" valign="top">
      <h3>🧹 Orphan Workspace Detection &amp; Cleanup</h3>
      Automatically identifies sessions pointing to local project folders that no longer exist on disk — filter with <code>vibe list --orphan</code>, audit with <code>vibe doctor</code>, and reclaim disk space via <code>vibe prune --orphan</code>.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🖼️ Multimedia &amp; Checkpoint Breakdown</h3>
      Splits desktop agent storage into <strong>Transcript/DB</strong>, <strong>Media/Assets</strong> (screenshots, recordings, generated images, browser/computer-use files), and <strong>Checkpoints</strong> (step snapshots &amp; artifacts).
    </td>
    <td width="50%" valign="top">
      <h3>📊 Dark-Theme Web Dashboard</h3>
      Built-in <code>vibe stats</code> local dashboard featuring agent brand colors, segmented storage composition bars, orphan workspace alerts, live Codex quota bars, and sortable token tables.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🔍 Full-Text Search &amp; Deep Inspection</h3>
      Multi-keyword AND search across all agents (including Antigravity transcripts &amp; FTS5 indices) with highlighted snippets; <code>vibe inspect</code> shows 5-metric token breakdowns and visual storage bars.
    </td>
    <td width="50%" valign="top">
      <h3>🧩 Cross-Agent Skill Sync &amp; Completion</h3>
      Unified personal skill matrix across 7 agents with one-command <code>register</code>, <code>deregister</code>, <code>inspect</code>, and <code>diff</code>, plus smart Tab completion for Bash, Zsh, Fish, and PowerShell.
    </td>
  </tr>
</table>

---

## 🚀 Installation

```bash
git clone https://github.com/QingchenJia/vibecoding-session-manager.git
cd vibecoding-session-manager
npm install -g .
```

> [!TIP]
> **Requirements:** Node.js `>= 18`
>
> `npm install -g .` installs the package globally from the current directory and automatically:
> 1. Runs `tsc` (via the `prepare` script) to compile TypeScript
> 2. Creates `vibe` / `vibe.cmd` wrappers in the global npm bin directory (already in your `PATH`)
> 3. **No manual environment variable configuration needed** — `vibe` works from any terminal and any directory

---

## ⚡ Command Cheat Sheet

| Category | Command | Description |
|:---:|---|---|
| **Sessions** | `vibe list` | List sessions grouped by agent (`--agent`, `--orphan`, `--json`) |
| **Sessions** | `vibe delete` | Interactive checkbox multi-select deletion with orphan tags & freed-space summary |
| **Sessions** | `vibe delete-id <id> -a <agent>` | Delete a specific session and all associated DB/media/checkpoint files |
| **Cleanup** | `vibe prune -d <days> / --orphan` | Prune sessions older than N days and/or **orphaned workspace sessions** |
| **Analytics** | `vibe stats` | Launch dark-theme Web dashboard (storage split bars, orphans, quota & tokens) |
| **Analytics** | `vibe inspect <id> -a <agent>` | Inspect workspace status, storage breakdown bars, message previews, and tokens |
| **Search** | `vibe search "<query>"` | Full-text search user messages across all agents with highlighted snippets |
| **Health** | `vibe doctor` | Audit paths, permissions, orphan workspaces, orphan media/brain dirs, and storage split |
| **Skills** | `vibe skills` | Overview matrix of all personal skills across 7 agents |
| **Skills** | `vibe skills register / deregister` | Copy-register or remove a skill across agents |
| **Skills** | `vibe skills inspect / diff` | Inspect skill files or diff a skill between two agents |
| **Shell** | `vibe completion install` | Auto-detect your shell and install Tab completion in one step |

---

## ⌨️ Shell Completion

Tab completion for **commands, agents, flags (including `--orphan`), skill names, and session IDs**.

```bash
vibe completion install     # Auto-detect shell and install in one step
```

```bash
vibe completion bash        # Bash
vibe completion zsh         # Zsh
vibe completion fish        # Fish
vibe completion powershell  # PowerShell
```

<details>
<summary><b>📖 Expand Manual Installation Steps</b></summary>

<br />

```bash
# Bash
vibe completion bash > ~/.local/share/bash-completion/completions/vibe
source ~/.local/share/bash-completion/completions/vibe

# Zsh
vibe completion zsh > ~/.zfunc/_vibe
# Ensure ~/.zfunc is in your fpath (add to ~/.zshrc):
#   fpath=(~/.zfunc $fpath)

# Fish
vibe completion fish > ~/.config/fish/completions/vibe.fish

# PowerShell
vibe completion powershell >> $PROFILE
```

> Restart your shell or source the file to activate.

</details>

### What Gets Completed

| Input | Tab Result |
|---|---|
| `vibe l` | `list` |
| `vibe d` | `delete`, `delete-id`, `doctor` |
| `vibe list --` | `--agent`, `--orphan`, `--json`, `--help` |
| `vibe prune --or` | `--orphan` |
| `vibe list -a a` | `antigravity` |
| `vibe list -a c` | `claude`, `copilot`, `codex` |
| `vibe list -a g` | `gemini` |
| `vibe list -a o` | `opencode` |
| `vibe list -a r` | `reasonix` |
| `vibe skills r` | `register` |
| `vibe inspect bd` | `bd378032-fef2-...` (session ID) |

---

## 🏷️ Agent Names

In all commands, agents are referenced by short names (run `vibe --help` at any time):

| Name | Agent | Form Factor | Brand Color |
|:---:|---|:---:|:---:|
| `claude` | **Claude Code** | CLI | ![#CC7832](https://img.shields.io/badge/Claude_Code-CC7832?style=flat-square) |
| `codex` | **Codex (OpenAI)** | Desktop + CLI + VS Code | ![#10A37F](https://img.shields.io/badge/Codex-10A37F?style=flat-square) |
| `antigravity` | **Antigravity** | Desktop Agent IDE | ![#FF4D8D](https://img.shields.io/badge/Antigravity-FF4D8D?style=flat-square) |
| `copilot` | **GitHub Copilot** | Desktop IDE | ![#00B8D4](https://img.shields.io/badge/Copilot-00B8D4?style=flat-square) |
| `reasonix` | **Reasonix** | CLI | ![#7C5CFF](https://img.shields.io/badge/Reasonix-7C5CFF?style=flat-square) |
| `opencode` | **OpenCode** | CLI | ![#F97316](https://img.shields.io/badge/OpenCode-F97316?style=flat-square) |
| `gemini` | **Gemini CLI** | CLI | ![#4285F4](https://img.shields.io/badge/Gemini_CLI-4285F4?style=flat-square) |

---

## 💬 Session Commands

### 📋 `vibe list` — List sessions with storage & orphan indicators

```bash
vibe list                        # show all agents (with storage split & orphan badges)
vibe list --agent antigravity    # only Antigravity desktop sessions
vibe list --agent codex          # only Codex (Desktop + CLI) sessions
vibe list --orphan               # only sessions whose local project folder was deleted
vibe list --json                 # machine-readable JSON (includes storageBreakdown & workspacePath)
```

Output shows **session ID**, **project/conversation title**, **last activity time**, **total size**, and a `⚠ orphan` badge when the session's local workspace folder no longer exists. Per-agent footers summarize `(Text · Media · Checkpoints)` whenever media or checkpoint assets are present.

---

### 🗑️ `vibe delete` — Interactive session deletion

```bash
vibe delete                          # interactive multi-select across all agents
vibe delete --agent antigravity      # filter to Antigravity first, then interactive
vibe delete --all --agent codex      # delete ALL Codex sessions at once (with confirmation)
vibe delete --all                    # delete ALL sessions from ALL agents (with confirmation)
```

> [!CAUTION]
> `--all` permanently deletes all sessions and associated media/checkpoint files in the selected scope. Always verify the count and size in the confirmation prompt.

---

### 🎯 `vibe delete-id` — Delete a specific session by its ID

```bash
vibe delete-id <session-id> -a antigravity
vibe delete-id <session-id> -a codex
```

---

### 🧹 `vibe prune` — Prune stale or orphaned workspace sessions

```bash
vibe prune -d 30                         # delete sessions untouched for 30+ days
vibe prune --orphan                      # delete ALL sessions pointing to deleted local project folders
vibe prune --orphan -a antigravity       # only prune orphaned Antigravity sessions
vibe prune --orphan -d 14 --dry-run      # preview orphaned sessions older than 14 days
```

The preview lists each session's missing workspace path (`[missing: <path>]`) along with the aggregate `Text / Media / Checkpoints` space to be reclaimed.

---

### 📊 `vibe stats` — Web dashboard for session & storage analytics

```bash
vibe stats                # launch dashboard (random port)
vibe stats --port 3000    # specify port
```

Launches a local web server and opens a dark-theme browser dashboard featuring agent brand colors:
- 🃏 **Overview cards & Storage Composition Bars** — session counts, total disk usage, and a segmented **Text (blue) / Media (purple) / Checkpoints (amber)** bar
- ⚠️ **Orphan Workspace Tracking** — highlights the count and reclaimable size of orphaned sessions on both agent cards and session rows
- 📈 **Account & Live Quota** — plan type detection plus real-time **5-hour** and **1-week** remaining quota bars for Codex (cached for 30s)
- 🪙 **Token Breakdown & Detail Modal** — sortable session table and rich modal view with workspace status, storage breakdown bar, token usage, and message previews

---

### 🔬 `vibe inspect` — Deep session & storage inspection

```bash
vibe inspect <session-id> -a antigravity # Antigravity: workspace status, storage bar, transcript & tokens
vibe inspect <session-id> -a codex       # Codex Desktop/CLI: SQLite + rollout + desktop media files
vibe inspect <session-id> -a claude      # Claude Code: full JSONL parse with preview
vibe inspect <session-id> -a copilot     # Copilot: transcript summary and file paths
vibe inspect <session-id> -a reasonix    # Reasonix: events JSONL summary
vibe inspect <session-id> -a opencode    # OpenCode: SQLite/JSON storage summary
vibe inspect <session-id> -a gemini      # Gemini CLI: JSON chat/checkpoint summary
```

Displays project/title, session ID, **local workspace path (with orphan warning if deleted)**, last activity, total size, **visual `Storage Breakdown` bars (`Transcript/DB`, `Media/Assets`, `Checkpoints`)**, first/last user messages, message count, unified 5-field token usage, and raw file list.

#### 🪙 Unified Token Usage Fields

| Field | Description |
|---|---|
| `Input` | Uncached input tokens |
| `Cache Hit` | Tokens served from prompt cache (`cache_read_input_tokens` / `cached_input_tokens` / `cache_read_tokens`) |
| `Cache Create` | Tokens used to create prompt cache |
| `Output` | Output tokens |
| `Total` | Sum of all fields above |

<details>
<summary><b>📐 Expand Per-Agent Token Extraction Details</b></summary>

<br />

- **Antigravity** — extracted and summed across `PLANNER_RESPONSE` entries (`input_tokens`, `cache_read_tokens`, `cache_creation_tokens`, `output_tokens`) in `brain/<id>/.system_generated/logs/transcript.jsonl`.
- **Codex (Desktop & CLI)** — extracted from cumulative `token_count` events in rollout JSONL files (`input_tokens`, `cached_input_tokens` mapped to `Cache Hit` and deducted from raw `input_tokens` to avoid double-counting, and `output_tokens`), falling back to `tokens_used` in `state_5.sqlite`.
- **Claude Code** — extracted from `message.usage` in assistant JSONL entries with streaming-chunk deduplication.
- **Copilot** — extracted from `completionTokens` in VS Code `chatSessions` JSONL.
- **Reasonix / OpenCode / Gemini CLI** — extracted from SQLite session columns or JSON/JSONL `usage` / `tokenUsage` objects.

</details>

---

### 🔍 `vibe search` — Full-text search across session content

```bash
vibe search "docker compose"                # search across all Desktop & CLI agents
vibe search "OAuth" --agent antigravity     # search Antigravity transcripts & FTS5 index
vibe search "PostgreSQL" --agent codex      # search Codex Desktop & CLI threads
vibe search "API" --since 30 --limit 5      # last 30 days, max 5 sessions
```

---

### 🩺 `vibe doctor` — Cross-agent health & orphan diagnostics

```bash
vibe doctor
```

Audits paths, SQLite integrity, and permissions across all 7 agents, with desktop-focused checks:
- **Orphan Workspace Warnings**: counts sessions in Antigravity (`workspace_uris`) and Codex Desktop (`threads.cwd`) whose local project directories no longer exist, reporting reclaimable bytes
- **Storage Split Summary**: reports `Text · Media · Checkpoints` totals per desktop agent
- **Orphan Artifact Detection**: flags orphaned `brain/<id>` folders in Antigravity, orphaned `generated_images/<id>` folders and rollout files in Codex, empty session files, and invalid JSONL lines

---

## 🧩 Skill Commands

`vibe skills` provides a unified personal skill matrix and cross-agent registration across all 7 Desktop & CLI agents (built-in system skills are excluded):

```bash
vibe skills                                                        # table of personal skills across all 7 agents
vibe skills --json                                                 # machine-readable JSON output
vibe skills register my-skill --to antigravity                     # auto-discover source and register to Antigravity
vibe skills register my-skill --to codex --from antigravity        # copy skill from Antigravity to Codex
vibe skills deregister my-skill --from claude                      # remove skill from an agent
vibe skills inspect my-skill                                       # show paths & file listings per agent
vibe skills diff my-skill antigravity codex                        # compare SKILL.md and files between two agents
```

---

## 🤖 Supported Agents

| Agent | Sessions, Media & Checkpoints | Skills |
|---|---|---|
| ![Claude Code](https://img.shields.io/badge/Claude_Code-CC7832?style=flat-square&logo=anthropic&logoColor=white) | `~/.claude/projects/<encoded>/*.jsonl` | `~/.claude/skills/` |
| ![Codex](https://img.shields.io/badge/Codex_(Desktop_%26_CLI)-10A37F?style=flat-square&logo=openai&logoColor=white) | `~/.codex/state_5.sqlite`, `sqlite/codex.db`, `thread_history_1.sqlite`, `sessions/`, `archived_sessions/`, `generated_images/`, `browser/`, `computer-use/` | `~/.codex/skills/` (system skills in `.system/`) |
| ![Antigravity](https://img.shields.io/badge/Antigravity-FF4D8D?style=flat-square&logo=google&logoColor=white) | `~/.gemini/antigravity/conversation_summaries.db`, `conversations/*.db`, `brain/<id>/` (transcripts, media, step snapshots & artifacts), `annotations/` | `~/.gemini/config/skills/` |
| ![Copilot](https://img.shields.io/badge/GitHub_Copilot-00B8D4?style=flat-square&logo=githubcopilot&logoColor=white) | `<appData>/Code/User/workspaceStorage/<hash>/` + transcripts | `~/.copilot/skills/` |
| ![Reasonix](https://img.shields.io/badge/Reasonix-7C5CFF?style=flat-square&logo=sparkles&logoColor=white) | `~/.reasonix/session-state/`, `~/.reasonix/sessions/`, project `.reasonix/` JSONL | `~/.reasonix/skills/` |
| ![OpenCode](https://img.shields.io/badge/OpenCode-F97316?style=flat-square&logo=terminal&logoColor=white) | `~/.local/share/opencode/opencode.db`, `opencode-*.db`, and `project/*/storage/session/` | `~/.config/opencode/skills/` |
| ![Gemini CLI](https://img.shields.io/badge/Gemini_CLI-4285F4?style=flat-square&logo=googlegemini&logoColor=white) | `~/.gemini/tmp/<project_hash>/chats/*.json` and checkpoint JSON files | `~/.gemini/skills/` |

> [!NOTE]
> Scanners gracefully return zero sessions when an agent is not installed. Custom data roots are supported via `ANTIGRAVITY_DATA_DIR`, `ANTIGRAVITY_CONFIG_DIR`, `CODEX_HOME`, and `OPENCODE_DATA_DIR`.

<details>
<summary><b>📚 Expand Antigravity &amp; Codex Desktop Storage Notes</b></summary>

<br />

- **Antigravity (Desktop Agent IDE)**
  - **Discovery & Workspace Resolution**: combines `conversation_summaries.db` (decoding `file://` URIs in `workspace_uris` to verify whether local project directories still exist), `conversations/<id>.db` trajectory databases, and `brain/<id>/` directories.
  - **Storage Breakdown**: `conversations/<id>.db*`, `annotations/<id>.pbtxt`, and `.system_generated/logs/*` count toward **Transcript/DB**; `.user_uploaded/`, `browser_sandbox/`, and image/video/audio/PDF files count toward **Media/Assets**; `.system_generated/steps/`, Markdown artifacts, and `scratch/` count toward **Checkpoints**.
  - **Deletion**: removes `conversations/<id>.db*`, `brain/<id>/`, `annotations/<id>.pbtxt`, and matching rows in `conversation_summaries.db` (including `conversations_fts`).

- **Codex (Desktop + CLI + VS Code)**
  - **Discovery & Workspace Resolution**: reads `threads` from `state_5.sqlite` (detecting `Codex Desktop` / `codex_work_desktop` originators and verifying local `cwd` existence) plus `local_thread_catalog` in `sqlite/codex.db` (distinguishing `local` vs remote `ssh/wsl` hosts to avoid false orphan flags), alongside `session_index.jsonl`, `sessions/`, and `archived_sessions/`.
  - **Storage Breakdown**: active rollout JSONL files and primary state/log DB shares count toward **Transcript/DB**; `generated_images/<id>/`, `attachments/<id>/`, `browser/sessions/<id>*`, and `computer-use/sessions/<id>*` count toward **Media/Assets**; `archived_sessions/` rollouts and `thread_history_1.sqlite` / `sqlite/codex.db` ledger shares count toward **Checkpoints**.
  - **Deletion**: cleans `state_5.sqlite`, `logs_2.sqlite`, `thread_history_1.sqlite`, `sqlite/codex.db`, `session_index.jsonl`, active & archived rollout files, and per-thread `generated_images`, `attachments`, `browser`, and `computer-use` assets.

</details>

---

## 🏗️ Architecture

### Overview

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

- **Sessions & Asset Breakdown** — Each agent implements `IScanner`; desktop scanners additionally populate `workspacePath`, `isOrphanWorkspace`, and `storageBreakdown` (`transcriptBytes` / `mediaBytes` / `checkpointBytes`), orchestrated by `ScannerRegistry`.
- **Skills** — `SkillRegistry` scans personal skill directories across all 7 agents (including `~/.gemini/config/skills/` for Antigravity and `~/.codex/skills/` for Codex) and handles copy-registration, removal, inspection, and diffs.

<details>
<summary><b>📁 Expand Full Source Tree</b></summary>

<br />

```text
src/
├── index.ts                      # CLI entry point (commander, including --orphan list/prune)
├── types.ts                      # Shared interfaces (Session, StorageBreakdown, AgentType, etc.)
├── completion.ts                 # Shell completion scripts and dynamic handler
├── utils/
│   ├── platform.ts               # Cross-platform detection (Windows/macOS/Linux)
│   └── formatters.ts             # Time, byte, and path formatting
├── scanners/
│   ├── base-scanner.ts           # Abstract scanner (file stats, file:// URI decoding, orphan checks)
│   ├── antigravity-scanner.ts    # Antigravity desktop session, media/checkpoint & orphan scanner
│   ├── codex-scanner.ts          # Codex Desktop & CLI session, media, catalog & cleanup scanner
│   ├── claude-code-scanner.ts    # Claude Code session discovery and deletion
│   ├── copilot-scanner.ts        # GitHub Copilot session discovery and deletion
│   ├── reasonix-scanner.ts       # Reasonix session discovery and deletion
│   ├── opencode-scanner.ts       # OpenCode session discovery and deletion
│   ├── gemini-scanner.ts         # Gemini CLI session discovery and deletion
│   └── registry.ts               # Scanner registry — orchestrates all 7 agent scanners
├── skills/
│   ├── skill-registry.ts         # Cross-agent skill discovery, register, deregister, inspect, diff
│   └── display.ts                # Skill overview matrix, inspect, diff, JSON output
├── search/
│   ├── search.ts                 # Full-text search (including Antigravity transcript & FTS5)
│   └── display.ts                # Search result display with term highlighting
├── doctor/
│   ├── doctor.ts                 # Health check, orphan workspace audit, orphan media/brain detection
│   └── display.ts                # Health check result display
├── ui/
│   ├── display.ts                # Terminal output, storage breakdown summaries, orphan badges
│   ├── inspect.ts                # Session detail & visual storage breakdown bars
│   └── interactive.ts            # Interactive deletion UI
└── web/
    ├── server.ts                 # HTTP server & live analytics API
    ├── html.ts                   # Dark-theme dashboard (storage composition bars & orphan pills)
    └── quota.ts                  # Account detection and live quota fetching
```

</details>

---

## 🛠️ Development

```bash
npm run dev     # run with tsx (no compile step needed)
npm run build   # compile TypeScript to dist/
npm run check   # type-check only (no emit)
npm test        # run Node test suite through tsx
```

---

<div align="center">

Made with ❤️ for AI-assisted developers · Licensed under **MIT**

<a href="#top">⬆️ Back to Top</a>

</div>
