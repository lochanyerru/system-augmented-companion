# Changelog

All notable changes to this project. Format follows Keep a Changelog; versions
are pre-1.0 and the product name is not final (D-005).

## [0.1.0] — unreleased

### P1-03 — F-01 approval boundary hardening
- Removed approval-token data from the renderer-facing shared API and preload bridge.
- Changed the IPC handler to pass only the validated action id; additional renderer arguments are ignored.
- Changed first-release policy to allow only read-only actions. All `low` and `high` actions remain blocked, regardless of forged approval-shaped input.
- Added policy and executor regression tests, including a forged legacy second argument.
- Updated the safety design to reflect the strictly read-only boundary.
- **Not yet validated locally:** typecheck, automated tests and production build still need to be run on the development machine.

### P1-03 — source audit
- Inspected the existing telemetry mapping, policy gate, executor, audit log, IPC validation and tests.
- Documented approval-token forgery, missing-value-to-zero mappings, startup JSON key-casing mismatch, missing verification enforcement and swallowed audit-write failures in `docs/P1-03-source-audit.md`.
- Static inspection only: application runtime, Bun tests and production build were not run. No source fix is claimed.

### SAC first-release foundation planning
- Established `docs/SAC-v1-first-release-scope.md` as the governing first-release scope.
- Recorded the optional cloud language model using the user's own API key (BYOK), with local read-only system monitoring and strict separation between conversational AI and OS execution (D-013).
- Updated the task board and contributor guidance to distinguish the first Windows release from the longer-term product vision.
- No application source code or dependencies changed in this planning step.


First working build: system awareness, a desktop shell, and a permission gate
that provably refuses. It performs **no** changes to the machine.

### Added — system awareness (M1)

- One formatted `Get-CimInstance` call every 3 s collecting CPU load, memory,
  fixed volumes, battery state and the top processes by working set, parsed by
  pure functions in `src/main/telemetry/parse.ts`.
- Threshold evaluation in `src/main/telemetry/observe.ts` producing findings
  with severity, plain-English detail and the evidence numbers behind them.
- Sampling pauses when the window is hidden or minimized (3 s visible, 0 when
  hidden) and reads immediately when the window is shown again.
- Battery health from a cached `powercfg /batteryreport /xml` report: design vs
  full-charge capacity and cycle count, or an explicit `unavailable`.
- Startup entries read from the Run keys, startup folders and logon tasks as a
  read-only action.

### Added — desktop shell (M2)

- Electron main window with a tray icon, single-instance lock, and a global
  summon shortcut (`Control+Alt+Space`) whose registration failure is surfaced
  in the UI instead of being hidden.
- Status view with live numbers, a CPU history sparkline and findings; History
  view over the audit log; Settings view with the shortcut and app paths.
- Deterministic command bar (`status`, `cpu`, `memory`, `disk`, `battery`,
  `top`, `startup`, `why slow`, `safety`, `history`, `plan`) that answers only
  from collected readings and returns its evidence.
- Preload `contextBridge` exposing a fixed `AssistantApi`; `nodeIntegration` is
  off, `contextIsolation` is on, and the renderer has a restrictive CSP.

### Added — safety layer (M2b)

- Pure policy gate (`src/main/safety/policy.ts`) with `read` / `low` / `high`
  risk levels, approval tokens bound to one action id and risk level, a 120 s
  expiry, and a typed-id requirement for high-risk actions.
- Single executor (`src/main/safety/executor.ts`) as the only place that spawns
  anything; it audits before and after every attempt and records whether the
  result was actually verified.
- Audit log at `audit.jsonl` in `userData`: JSONL, 5 MB rotation with 5 files,
  no command-bar text and no file contents (D-008).
- Two registered actions: `read.startup-list` (read) and `demo.noop-change`
  (low, performs no change) — present only to prove the gate refuses an
  unapproved low-risk action and logs the refusal.

### Security

- No network access anywhere in the app, no accounts, no telemetry (D-002).
- Never auto-elevates; no `runas`, no UAC prompt, no self-restart elevated
  (D-006).
- Exit code 0 from a spawned command is never treated as success; every
  mutating action must re-read state to verify its effect.

### Known limitations

- No language model: answers are deterministic and cover only the intents above
  (D-004).
- No `low` or `high` action is enabled in v1; the demo action changes nothing.
- No installer or signing; v1 runs from source (D-010).
- Disk queue length, GPU load and thermal throttling are not measured, so
  "why slow" can honestly answer "nothing measured explains it".

### Phase 0 — assessment and governance (documentation only)

- Phase 0 assessment record: spec copied verbatim (hash-verified),
  `docs/INVENTORY.md`, three-way evidence labels, Freebuff review passes A and B
  and ChatGPT's architecture review as §2 of `docs/PHASE0-ASSESSMENTS.md`.
- Governance aligned with SAC v0.1: D-011 makes the spec governing, D-012 permits
  the private repository through Gate 1 and Gate 2, and D-001, D-004 and D-010
  are marked reopened rather than reversed.
- Gate 1 executed: private repository `system-augmented-companion` created, with
  `origin` added and nothing pushed.
- Gate 2 executed: `main` pushed as `d826fe8` — 3 commits, 59 files, remote ref
  equal to local HEAD, repository still private, `main` the only branch (see
  `docs/PHASE0-VERIFICATION.md` §4).
- No source, test, dependency, lockfile or configuration change was made in
  Phase 0; `git diff a4411e3..HEAD` touches Markdown files only, except the
  five stub files it adds.
- Claude and Antigravity assessments remain pending, so the four-agent
  requirement in SAC §10 is not yet met.
