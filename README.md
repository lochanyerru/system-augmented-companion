# Windows Assistant

A local desktop assistant for Windows 11. It watches the machine, explains what
it finds in plain English, and puts every action behind a permission gate. This
build **changes nothing** on your PC.

> **Project status:** This README describes the existing Windows prototype, not the completed SAC first release. The governing first-release scope and implementation plan are in [docs/SAC-v1-first-release-scope.md](docs/SAC-v1-first-release-scope.md). The agreed design includes an optional cloud language model using the user's own API key; that integration has not yet been implemented in this prototype.

Everything runs on your computer: no network calls, no accounts, no telemetry
(D-002).

## What it does today

- **Live system readings** every 3 s while the window is open: CPU load, memory,
  free space per drive, battery charge and health, and the processes using the
  most memory.
- **Findings** with thresholds: sustained CPU load, low memory, low disk space,
  battery wear, a long startup list. A number that could not be read shows as
  `unavailable`, never as zero.
- **Command bar** answering `status`, `cpu`, `memory`, `disk`, `battery`, `top`,
  `startup`, `why slow`, `safety`, `history` and `plan` from the readings it
  actually collected, with the evidence attached.
- **Tray icon, summon shortcut and single-instance** behaviour; the app keeps
  running in the tray, and sampling pauses while it is hidden.
- **Permission gate and audit log** for actions: two actions are registered, one
  read-only and one demo that changes nothing.

## What it does not do

- No language model. Answers are deterministic and limited to the intents above
  (D-004). `AppInfo.planner` reports `null` and the UI says so.
- No `low` or `high` action is enabled, so nothing can modify your system.
- No installer, signing or auto-update: it runs from source (D-010).
- It never elevates itself (D-006).

## Run it

Requires Bun and Node 26+ on Windows.

```bash
bun install
bun run icon     # once: writes assets/icon.png
bun run dev      # builds main + preload, starts the renderer, opens the window
```

Production-style run from the built output:

```bash
bun run build
bun x electron .
```

Checks:

```bash
bun run typecheck
bun test
```

## The safety model

```
Planner ──► ActionSpec[] ──► policy (pure) ──► executor ──► verify ──► audit
```

Read-only checks run automatically. Anything that changes state needs an
approval token bound to that one action and its risk level, valid for 120 s;
high-risk actions additionally require typing the action id. The executor is the
only code allowed to spawn anything, and it audits before and after each attempt
— including refusals. Exit code 0 is never treated as success: a mutating action
must re-read state and prove its effect.

To see the refusal path: History view → **Attempt demo action without approval**.
It returns `needs-approval` / `skipped` and leaves a record in the audit log at
`%APPDATA%\windows-assistant\audit.jsonl`.

Details: [docs/DESIGN-safety.md](docs/DESIGN-safety.md).

## Layout

```
src/main/        Electron main: telemetry, battery, safety, command intents
src/preload/     contextBridge exposing a fixed AssistantApi
src/renderer/    React UI: Status, CommandBar, History, Settings
src/shared/      Types shared across processes
tests/           Pure-function tests for parsing, thresholds and policy
docs/            Telemetry and safety design notes
```

## Documents

| File | Contents |
| --- | --- |
| [PROJECT_BRIEF.md](PROJECT_BRIEF.md) | What the assistant is for and who it serves |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Process layout and data flow |
| [DECISION_LOG.md](DECISION_LOG.md) | D-001…D-010, with consequences |
| [TEAM_RULES.md](TEAM_RULES.md) | Working agreements and honesty rules |
| [TASK_BOARD.md](TASK_BOARD.md) | Milestones and their state |
| [CHANGELOG.md](CHANGELOG.md) | What changed in 0.1.0 |
| [AGENTS.md](AGENTS.md) | Notes for AI assistants working in this repo |

## State it keeps

Only under `%APPDATA%\windows-assistant`: `preferences.json` and
`audit.jsonl` (JSONL, 5 MB × 5 files, no input text or file contents — D-008).
