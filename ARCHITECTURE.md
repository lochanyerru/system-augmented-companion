# Architecture

## First-release boundary

The governing first-release requirements are in `docs/SAC-v1-first-release-scope.md`.
This architecture describes the existing prototype and must be evolved to meet
that scope without weakening its trust boundary.

For the first release:
- Windows telemetry remains local and read-only.
- The optional cloud language model is a text-only conversational component.
- Any model provider call stays in the trusted main process; provider credentials
  never enter the renderer.
- Only minimum relevant device context may be sent after the user has approved
  a clear sharing flow.
- Model output cannot invoke PowerShell, the executor, filesystem writes,
  process termination, service control or Windows settings changes.
- The model-provider interface is provider-neutral. Provider, usage budget,
  credential storage and context-consent design must be selected before a
  provider-specific network integration is implemented.
- Without a configured model, the application must state its limited fallback
  capability honestly.

## Shape

One trust boundary, one vertical slice. The permission layer is the centre; the
other layers plug into it rather than growing beside it.

```
renderer (sandboxed React)
        │  typed IPC only (no node, no shell)
        ▼
main process
   ├── telemetry/  PowerShell queries → Snapshot (plain data)
   │      └── observe.ts   pure: Snapshot → Finding[]
   ├── command/    pure: text + Snapshot → answer + evidence  (the Planner seam)
   └── safety/     policy (pure) → executor (only spawner) → audit (JSONL)
```

### The rule

**AI proposes, determinism decides, the OS confirms.**

1. A planner (a model, later) may only produce intent — an answer, or a list of
   `ActionSpec` ids. It never touches `runPowerShell`.
2. `safety/policy.ts` decides, purely, whether an action may run. It has no I/O
   and no clock of its own (`now` is passed in), so it is fully unit-tested.
3. `safety/executor.ts` is the only code that performs an action, so the audit
   log cannot be bypassed by adding a feature elsewhere.
4. Success is never reported from an exit code. Each action may supply a
   `verify()` that re-reads real state; without confirmation the outcome is
   `failed`.

In this build the planner is `null`: the command bar answers deterministically
from live readings. That keeps the app real without any model dependency (D-004).

## Processes and security posture

| Concern | Choice |
|---|---|
| Shell | Electron 45, main + preload + renderer |
| Renderer isolation | `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false` |
| Bridge | Fixed `AssistantApi` methods exposed via `contextBridge`; no dynamic channel names |
| Navigation | All `will-navigate` and new windows denied |
| CSP | `default-src 'self'`, no remote origins |
| Elevation | Never auto-elevated; admin-requiring actions must say so |
| Storage | `%APPDATA%/windows-assistant` only |

## Data flow

- **Sampler** (`telemetry/sampler.ts`) runs one PowerShell pass per tick: CPU,
  memory, volumes, top processes, battery charge. System details and the startup
  list refresh every 20 ticks instead of every tick.
- The sampler computes findings with `observe()` and pushes a `TelemetryPayload`
  to the renderer over `telemetry:update`.
- Sampling **stops** when the window is hidden, so the assistant never becomes
  the load it reports.
- **Battery health** is separate and on demand: `powercfg /batteryreport /xml`,
  cached for ten minutes, because it spawns a process and writes a temp file.

## Modules

| Path | Responsibility |
|---|---|
| `src/shared/*` | Plain types and formatters. No node/electron imports. |
| `src/main/telemetry/ps.ts` | The only PowerShell transport: argv array, timeout, JSON only |
| `src/main/telemetry/sources.ts` | Query scripts + mapping to app types |
| `src/main/telemetry/observe.ts` | Pure thresholds → findings with evidence |
| `src/main/telemetry/sampler.ts` | Cadence, history, slow-refresh caching |
| `src/main/battery/report.ts` | powercfg XML → health %, cached |
| `src/main/command/intents.ts` | Deterministic intents; the Planner seam |
| `src/main/safety/policy.ts` | Pure risk decision |
| `src/main/safety/executor.ts` | Gate → run → verify → audit |
| `src/main/safety/audit.ts` | JSONL log with size rotation |
| `src/main/ipc/handlers.ts` | Validation at the trust boundary |
| `src/preload/index.ts` | The bridge |

## Why Electron (and what it costs)

Node and Bun are present; no .NET SDK is. Electron gives a global hotkey, tray,
notifications and a chat UI with no large prerequisite install, and its main
process can call PowerShell directly — which is the Windows integration layer
the brief describes. Cost: roughly 150 MB installed, and a browser engine in the
trust boundary, which is why the renderer is sandboxed and bridged rather than
given node access. A native WinUI/WPF build remains possible later, at the price
of one .NET SDK install and a rewrite of the shell only.

## Deliberate non-goals

No background service, no driver, no kernel component, no auto-start at login
(until asked for), no network calls of any kind in this build.
