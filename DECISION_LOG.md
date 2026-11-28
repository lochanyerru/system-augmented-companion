# Decision Log

One entry per durable decision. `D-00x` ids are referenced from code comments and
the task board, so append rather than renumber.

---

## D-001 — Electron + TypeScript + React, built with electron-vite and Bun

**Status:** accepted (M2)

**Context.** The handover left the stack open. The machine has Node 26.5.1 and
Bun 1.4.2 but **no .NET SDK**, so a WPF/WinUI assistant could not be built or
verified here. A browser-only app cannot read CPU, disk, battery or startup
entries either.

**Decision.** Electron 45 main process for all privileged work, a preload script
with `contextBridge`, and a React 19 renderer. `electron-vite` bundles the three
targets; Bun runs scripts and tests.

**Consequences.** One language end to end, real system access, and a testable
pure core (parsers, thresholds, policy). Cost is a ~200 MB runtime and a larger
attack surface, which is why the preload surface is small and fixed.

---

## D-002 — Local only: no network calls, no telemetry, no accounts

**Status:** accepted (M1)

**Context.** The assistant reads machine state, which is personal.

**Decision.** Nothing in the app opens a socket. No analytics, no crash
reporting, no update check, no cloud model. All state is files under Electron's
`userData` directory.

**Consequences.** The app works offline and cannot leak readings. The cost is
that improvements ship only when the user rebuilds, and v1 has no LLM (D-004).

---

## D-003 — Git local only; no remote, no push

**Status:** accepted (M0)

**Decision.** The repository is initialised locally with an initial commit.
Adding a remote or pushing is a separate, explicit decision by the user.

**Consequences.** History exists for review and rollback of the source, but
nothing is published. Credentials are never involved.

---

## D-004 — No LLM in v1; the planner seam is explicit and null

**Status:** accepted (M1)

**Context.** The handover describes plain-English explanations. A language model
would help with arbitrary questions, but it also introduces cost, latency, a
network dependency (contradicting D-002) and a new way to be confidently wrong.

**Decision.** v1 uses a deterministic command bar (`src/main/command/intents.ts`)
that answers only from readings actually collected and always returns the
evidence it used. The `Planner` seam returns the same shape a model would
(`intent`, `answer`, `evidence`, later `ActionSpec[]`), so a model can be added
later without touching the executor. `AppInfo.planner` reports `'null'` so the
UI can state plainly that no model is attached.

**Consequences.** Every answer is reproducible and citeable. Questions outside
the recognised intents get an honest "I cannot help with that yet" rather than a
guess. Adding a model later is a policy decision, not a refactor.

---

## D-005 — Product name not finalised

**Status:** open

**Decision.** The package is `windows-assistant` and the window title is
"Windows Assistant". Renaming is a find-and-replace across `package.json`, the
window options, `appInfo.name` and the README.

---

## D-006 — Never auto-elevate

**Status:** accepted (M2b)

**Context.** Many plausible "fixes" (service changes, driver repair, disabling
startup entries under `HKLM`) require administrator rights.

**Decision.** The app never calls `runas`, never requests UAC elevation and
never restarts itself elevated. If an action needs elevation it must either be
declared `high` risk and refused for v1, or reported to the user as instructions
they run themselves.

**Consequences.** The assistant cannot silently widen its own privileges. Some
findings end at "here is what to do, in an elevated prompt", which is honest.

---

## D-007 — Sampling: 3 s visible, paused when hidden, one formatted CIM call

**Status:** accepted (M1)

**Context.** Polling PowerShell is the expensive part. Several small calls per
tick meant slow readings and duplicated process spin-up.

**Decision.** A single `Get-CimInstance` script collects CPU, memory, volumes,
battery and top processes with explicit `-Property` lists and formatted output,
parsed in `src/main/telemetry/parse.ts`. Cadence is 3000 ms while a window is
visible and 0 (stopped) while hidden or minimized; showing the window triggers an
immediate read.

**Consequences.** Roughly one short-lived `powershell.exe` every 3 s, with a 4 s
timeout so a hung call cannot pile up. `cadenceHiddenMs === 0` means "paused",
and the UI says so instead of showing a stale "live" label.

---

## D-008 — Audit log: JSONL, 5 MB × 5 files, no message text or file contents

**Status:** accepted (M2b)

**Decision.** Every action attempt — including refusals and policy denials — is
appended to `audit.jsonl` in `userData`, one JSON object per line, rotated at
5 MB with 5 retained files. Records hold the action id, risk, decision, reason,
outcome, verification result and a short detail string. They never contain
command-bar input, file names the user typed, or file contents.

**Consequences.** The user can always answer "what did it try to do?". Rotation
bounds disk use. Because input text is excluded, the log is safe to paste when
asking for help.

---

## D-009 — Battery health from `powercfg /batteryreport /xml`

**Status:** accepted (M1)

**Context.** Design capacity and cycle count are not exposed by CIM. The
`Win32_Battery` estimates are frequently wrong.

**Decision.** Run `powercfg /batteryreport /xml /output <temp>` on demand (not on
the 3 s cadence), parse design vs full-charge capacity, and cache the result for
the session. If the report is missing, unparseable or reports no battery, the UI
shows `unavailable` — never `0%`.

**Consequences.** One slow call at startup or on request, truthful health
numbers, and a clear "unavailable" state on desktops.

---

## D-010 — Unpackaged development run for v1

**Status:** accepted (M0)

**Decision.** v1 runs from source (`bun run dev`, or `bun run build` +
`electron .`). No installer, no code signing, no auto-update.

**Consequences.** Fast iteration and no signing certificate needed. Distribution
is an open question for a later milestone, and the first-run experience is a
terminal command rather than a Start-menu icon.
