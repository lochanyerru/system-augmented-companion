# Task Board

Statuses: Backlog → Assigned → In Progress → Review → Testing → Done · Blocked

## Done

| Id | Task | Milestone | Evidence |
|---|---|---|---|
| T-001 | Repository, toolchain, `AGENTS.md` handoff contract | M0 | `bun install`, `bun run icon` |
| T-002 | Governance docs: brief, architecture, team rules, changelog, decisions | M0 | this repo |
| T-010 | PowerShell transport with argv array, timeout and typed failure | M1 | `tests/parse.test.ts` |
| T-011 | Telemetry sources: system, live (CPU/mem/disk/process/battery), startup | M1 | app log |
| T-012 | Pure observation rules with evidence lines | M1 | `tests/observe.test.ts` |
| T-013 | Battery health via `powercfg /batteryreport /xml`, cached, "unavailable" fallback | M1 | app log |
| T-014 | Status view: cards, findings, largest-by-memory, machine summary | M1 | — |
| T-020 | Global shortcut Ctrl+Alt+Space with conflict surfacing | M2 | app log |
| T-021 | Tray, single-instance focus, hide-on-Esc, close-to-tray | M2 | — |
| T-030 | Pure policy gate with risk tiers and approval tokens | M2b | `tests/policy.test.ts` |
| T-031 | Executor: gate → run → verify → audit | M2b | `tests/policy.test.ts`, History view |
| T-032 | JSONL audit log with size rotation | M2b | History view |
| T-033 | Deterministic command intents + Planner seam (null) | M2b | — |

## In Progress

_None._

## Backlog

| Id | Task | Milestone | Notes |
|---|---|---|---|
| T-040 | Decide the allowed action list for release 1 | M3 | **Blocked on Product Owner** |
| T-041 | Application launch actions (allowlist, not arbitrary paths) | M3 | after T-040 |
| T-042 | Profiles (Gaming, Battery Saver, Coding, Study) as action chains | M3 | needs preview + undo per step |
| T-043 | Downloads organisation with preview and verified undo | M3 | file moves are high risk |
| T-044 | Per-sample telemetry cost measurement and budget assertion | M1 | `sampleMs` exists; no threshold asserted yet |
| T-050 | Log collection with explicit per-run permission | M4 | never read files silently |
| T-051 | Guided fixes and verified rollback | M4 | no restore-point promises without verification |
| T-060 | Preference memory (approved apps, folders, workflows) | M5 | |
| T-061 | History correlation: recurring issue detection | M5 | |
| T-070 | Shortcut rebinding UX hardening (conflict picker) | M2 | basic rebind exists in Settings |
| T-071 | Package/sign decision | — | D-010 says unpackaged for now |
| T-072 | Default chord `Ctrl+Alt+Space` is already owned by another app on the dev machine | M2 | Windows returned `registered=false`; the UI says so and Settings can rebind |

## Open questions for the Product Owner

1. Which system actions may release 1 perform? (T-040)
2. Model provider and monthly budget, when the Planner gains a model.
3. Repository hosting, when a remote is wanted.
