# Phase 0 — Existing Application Inventory

Scope: the repository as it stands at commit `a4411e3`, 46 tracked files,
185,080 bytes of tracked content. This describes what exists, not what it should
become. Nothing here was changed while writing it.

Labels used throughout:

- **[R] currently reproduced** — run in this session, output in
  `docs/PHASE0-VERIFICATION.md`.
- **[H] historically observed, not reproduced** — evidence from earlier work, not
  re-run during Phase 0.
- **[N] not yet tested** — no evidence either way. The default.

## 1. What this codebase is

A single-window Electron application that samples Windows system state, explains
it deterministically, and routes every action through a permission gate with an
append-only audit log. One laptop, no network, no accounts, no deployment
(D-001, D-002, D-010).

It is **not** described anywhere in the repository as SAC. The SAC v0.1 document
(`docs/SAC-spec-v0.1.md`) was added during Phase 0 and has not been reconciled
with this code. That reconciliation is what Phase 0 refuses to do and what a
later, approved phase must do.

## 2. Stack and dependency surface

| Layer | Choice | Version |
| --- | --- | --- |
| Desktop runtime | `electron` | ^45.5.0 |
| Build | `electron-vite` / `vite` | ^6.0.0 / ^8.4.0 |
| Language | `typescript` (strict) | ^7.0.2 |
| UI | `react`, `react-dom` | ^19.3.1 |
| JSX plugin | `@vitejs/plugin-react` | ^6.3.0 |
| Types | `@types/bun`, `@types/node`, `@types/react`, `@types/react-dom` | ^1.4.5 / ^26.6.11 / ^19.3.3 / ^19.3.0 |

- **Two runtime dependencies only** (`react`, `react-dom`); everything else is a
  build or type dependency. No HTTP client, no database driver, no native addon,
  no crypto library, no analytics package. [R]
- `"name": "windows-assistant"`, `"private": true`, version `0.1.0`. The name is
  a placeholder disowned by SAC; renaming is forbidden in Phase 0 (D-005 open).
- `bun.lock` is the only lock artifact, 38,532 bytes, the largest tracked file. [R]
- No `engines` field, so the Node/Bun versions the README states are not
  enforced anywhere. [R]

## 3. Module map

### 3.1 `src/main` — privileged process

| File | Responsibility | Notes |
| --- | --- | --- |
| `index.ts` | Window, tray, single-instance lock, shortcut wiring, sampler ownership, IPC registration, action registry | 9,466 bytes; the only composition root |
| `telemetry/ps.ts` | `runPowerShell()` — the single spawn point for `powershell.exe` | `execFile`, argv array, no shell; 4 s timeout; 8 MB buffer |
| `telemetry/sources.ts` | Three constant scripts and mapping of raw JSON to app types | Scripts are module constants, never built from input |
| `telemetry/parse.ts` | BOM strip, banner-tolerant JSON extraction, defensive coercion | Pure; unit tested |
| `telemetry/observe.ts` | Threshold evaluation producing findings with evidence lines | Pure; unit tested |
| `telemetry/sampler.ts` | Polling loop, in-flight guard, CPU streak and history, slow refresh every 20th tick | Reports `sampleMs`; stops when hidden |
| `battery/report.ts` | `powercfg /batteryreport /xml` to temp, parsed, cached 10 min | 15 s timeout; nulls preserved |
| `safety/policy.ts` | Pure decision: risk tiers, token binding, TTL, typed confirmation | No I/O; `now` injected |
| `safety/executor.ts` | The only place an action runs: decide → run → verify → audit | Audits denials and unknown ids |
| `safety/audit.ts` | JSONL append, 5 MB rotation keeping 5 files, tolerant read | Never throws into the action path |
| `memory/store.ts` | `preferences.json` read/write | Forces `allowLowRisk: false` on load |
| `command/intents.ts` | Deterministic command bar and the null `Planner` seam | Regex-routed; returns intent/answer/evidence |
| `ipc/handlers.ts` | IPC registration and input validation | Clamps limit 1–500, text 500 chars, accelerator regex, token sanitiser |
| `shortcut.ts` | `globalShortcut` register/unregister and status | Surfaces OS refusal instead of assuming success |

### 3.2 `src/preload` — one file, 1.5 kB built

`contextBridge.exposeInMainWorld('api', …)` exposing exactly the twelve methods
of `AssistantApi`. No dynamic channel names, no `ipcRenderer` exposure, no node
globals. [R]

### 3.3 `src/renderer` — React UI

| File | Responsibility |
| --- | --- |
| `App.tsx` | Shell: header, shortcut banner, command bar, three tabs, Esc hint |
| `views/Status.tsx` | Cards, findings, CPU sparkline, largest-by-memory, machine summary |
| `views/CommandBar.tsx` | Input → `runCommand` → answer + evidence |
| `views/History.tsx` | Audit table and the "attempt demo action without approval" control |
| `views/Settings.tsx` | Shortcut rebinding, battery health on demand, action list, install info |
| `lib/bridge.ts` | Optional `window.api` accessor; null in a plain browser |
| `index.html` | CSP: `default-src 'self'`, no inline script, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'` |
| `styles.css` | 7 kB of hand-written CSS |

Posture: `nodeIntegration: false`, `contextIsolation: true`, `sandbox: true`,
`setWindowOpenHandler` denies all, `will-navigate` prevented. [R]

### 3.4 `src/shared` — four files

`actions.ts` (ActionSpec, ApprovalToken, AuditRecord), `ipc.ts` (channels,
payloads, `AssistantApi`), `telemetry.ts` (Snapshot, Finding, readings),
`format.ts` (bytes, percent, time). No node or electron imports. [R]

### 3.5 `tests` and `scripts`

- `policy.test.ts` (11), `observe.test.ts` (9), `parse.test.ts` (9) — 29 pure
  tests. [R]
- `scripts/make-icon.ts` generates `assets/icon.png`. Not run in Phase 0. [N]

## 4. Safety model as implemented

```
Planner (null) ─► ActionSpec[] ─► policy (pure) ─► Executor ─► run ─► verify ─► audit
```

- Risk tiers `read` / `low` / `high`; an unknown tier or unknown action id is
  denied, never defaulted. [R]
- A token must match action id **and** risk level, be fresh (`120_000 ms`, future
  timestamps rejected), and high risk additionally requires
  `confirmText === spec.id`. [R]
- `allowLowRisk` is hard-forced to `false` on load, so the bypass cannot be
  enabled by editing `preferences.json`. [R]
- The executor records `approvedBy` as `policy` for read-only and `user`
  otherwise; failed verification downgrades the outcome to `failed`. [R]
- Two actions registered: `read.startup-list` (read) and `demo.noop-change`
  (low, changes nothing). No `high` action exists. [R]

## 5. Runtime behaviour

| Claim | Label | Evidence |
| --- | --- | --- |
| `tsc --noEmit` passes | [R] | exit 0, this session |
| 29 unit tests pass | [R] | `bun test`, this session |
| Production bundle builds | [R] | exit 0, this session |
| Live CPU/memory/disk/battery/startup values render | [H] | earlier CDP session; `runCommand('status')` matched real numbers |
| Denial of `demo.noop-change` written to `audit.jsonl` | [H] | earlier run, 3 records |
| Sampler pass 7,596 ms first / 1,410 ms steady / 4,117 ms slow refresh | [H] | earlier logs; not re-measured |
| `Ctrl+Alt+Space` returns `registered=false` here | [H] | earlier log; UI surfaces it, rebinding exists |
| Window renders correctly at any size | [N] | native window cannot be screenshotted here; never verified visually |
| Tray icon and menu work | [N] | not exercised |
| Esc hides, close-to-tray, single-instance focus | [N] | code read, not exercised |
| Battery health on a machine reporting capacity | [H] | earlier log reported `unavailable` here |
| macOS / Linux behaviour | [N] | every path calls `powershell.exe`; no cross-platform code exists |

## 6. Gaps relative to SAC v0.1 (observation only — no work implied)

None of this authorises a change.

1. **Identity.** Package name, window title, `appInfo.name` and README say
   "Windows Assistant"; SAC names the product "SAC — System Augmented
   Companion". Requires a rename Phase 0 forbids.
2. **Platform.** All telemetry is Windows/PowerShell specific; no seam or
   platform switch exists for SAC's PC-and-mobile goal.
3. **Launch paths.** One 1080×760 window. The shortcut-launched compact
   right-side panel and the full dashboard are both absent.
4. **Character.** No mini-chibi element, no first-run naming flow.
5. **Modes.** No Chat mode / Implementation mode split; one command bar, null
   planner.
6. **Actions.** Release-1 action set undecided (T-040 blocked); two placeholders.
7. **Document set.** SAC §12 documents did not exist; five stubs created in
   Phase 0 with status "awaiting phase approval".
8. **Mobile, sync, distribution.** Absent by design (D-002, D-010), undecided in
   SAC §18.

## 7. Non-findings, stated so they are not mistaken for problems

- No network calls, update check or analytics. [R]
- No credentials, tokens, private keys, `.env` files or personal paths tracked.
  [R] — scan in `docs/PHASE0-SECURITY.md`.
- No deployment or hosting configuration, and none is wanted.
- Working tree clean, single commit. [R]
