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

## Phase 0 — Assessment and governance alignment (documentation only)

| Id | Task | State | Evidence |
|---|---|---|---|
| P0-01 | Baseline Git state recorded before and after verification | Done | `docs/PHASE0-VERIFICATION.md` |
| P0-02 | Typecheck, unit tests and production build with quoted exit codes | Done | 0 / 29 pass / 0 |
| P0-03 | Inventory of the existing application, three-way evidence labels | Done | `docs/INVENTORY.md` |
| P0-04 | SAC v0.1 copied verbatim, identity proven by hash | Done | `sha256` match, `cmp` identical |
| P0-05 | Freebuff review pass A and pass B | Done, labelled as Freebuff's own | `docs/PHASE0-ASSESSMENTS.md` §5–6 |
| P0-06 | ChatGPT / Claude / Antigravity assessments | **Partially done — ChatGPT received 2026-11-29; Claude and Antigravity still open** | §2 verbatim; §3–4 marked PENDING |
| P0-07 | Security preflight over the whole history reachable from `main` | Done | `docs/PHASE0-SECURITY.md` |
| P0-08 | GitHub device auth and repository-name availability | Recorded in the Phase 0 report | `gh auth status` |
| P0-09 | Create the private repository | Done — Gate 1 approved and executed 2026-11-29 | `gh repo create system-augmented-companion --private`; API reports `private:true`, `visibility:"private"`, 0 branches at creation |
| P0-10 | Initial push | Done — Gate 2 approved and executed 2026-11-29; this recording commit awaits Gate 3 | `d826fe8` on `origin/main`; local HEAD = remote ref, 3 commits, 59 files, `git diff HEAD origin/main` empty — see `docs/PHASE0-VERIFICATION.md` §4 |

T-040–T-043 remain **Blocked**: Phase 0 recorded no authorisation for them and did
not dequeue them.

## Open questions for the Product Owner

These are **questions, not authorisation.** Each still needs a decision record and
written phase approval before any code moves.

1. Which system actions may release 1 perform? (T-040) — open and gating.
2. Model provider and monthly budget, when the Planner gains a model.
3. Repository hosting — answered by D-012: a private GitHub repository, released
   through Gate 1 and Gate 2, private only.
4. Which desktop targets, in what order? (SAC §18)
5. Which mobile platform first? (SAC §18)
6. AI provider strategy: bundled, BYOK or local model? (SAC §18)
7. Local-only data, or synchronised across devices? (SAC §18)
8. First-run experience: which launch path, panel behaviour, character naming?
   (SAC §18)
