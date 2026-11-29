# Phase 0 — Independent Assessments

The Phase 0 brief requires four contributing assessments: Freebuff (inventory and
coordination), ChatGPT (architecture), Claude (independent code, dependency and
security review) and Antigravity (module mapping and feasibility).

**Status of that requirement: NOT MET.** One agent produced the material below.
The three external sections are empty on purpose. Read the next paragraph before
treating anything here as a completed four-agent review.

## Why three sections are empty

SAC v0.1 §13 forbids claiming a review happened without evidence of it. This
agent has no channel to ChatGPT, Claude or Antigravity, so it cannot obtain their
findings. Writing plausible text under their names would be fabrication and would
defeat the purpose of independent review — the disagreements between independent
reviewers are the value. The sections are therefore stubs for the Product Owner to
paste real output into, with the date and prompt used.

To keep the phase from producing nothing, two **separate review passes of this
agent's own** follow. They are independent of the inventory pass, but they are
not ChatGPT and not Claude and must not be counted as their participation.

---

## 1. Freebuff — inventory and coordination

Full module map, dependency surface, safety model, labelled runtime claims and the
gap list against SAC are in `docs/INVENTORY.md`. Verification commands and outputs
are in `docs/PHASE0-VERIFICATION.md`. Secret and history scanning is in
`docs/PHASE0-SECURITY.md`.

Coordination summary:

- Baseline recorded before any change and re-recorded afterwards; the tree was
  clean at both points.
- Runtime claims predating this session are labelled "historically observed, not
  reproduced", never presented as current.
- No source, test, dependency or lockfile was modified. Documentation only.
- Two answers block implementation regardless of what these assessments conclude:
  the release-1 action list (T-040) and the platform targets (SAC §18).

---

## 2. Architecture assessment — PENDING EXTERNAL CONTRIBUTION

**PENDING EXTERNAL CONTRIBUTION — not written by this agent.**

*Slot for ChatGPT. Paste its architecture review here, with the date and the
prompt used, so the review can be told apart from this agent's passes.*

---

## 3. Independent code, dependency and security review — PENDING EXTERNAL CONTRIBUTION

**PENDING EXTERNAL CONTRIBUTION — not written by this agent.**

*Slot for Claude. Paste its code, dependency and security review here, with the
date and the prompt used.*

---

## 4. Module mapping and feasibility — PENDING EXTERNAL CONTRIBUTION

**PENDING EXTERNAL CONTRIBUTION — not written by this agent.**

*Slot for Antigravity. Paste its module map and feasibility assessment here, with
the date and the prompt used.*

---

## 5. Freebuff review pass A — architecture (this agent, not ChatGPT)

Method: read every file under `src/` and the design documents, then judge the
structure against the stated intent. Nothing was executed for this pass beyond the
checks already recorded.

### Structurally sound

1. **One execution path.** Every capability is an `ActionSpec` in one array in
   `src/main/index.ts` and can only run through `Executor.attempt`. There is no
   second route to `runPowerShell` from a planner or the renderer. This is the
   strongest property of the codebase, and the reason SAC's "Implementation mode"
   can be added later without inventing a second safety model.
2. **Trust boundary at the preload.** The renderer gets twelve named methods and
   nothing else, with `sandbox`, `contextIsolation`, no node integration, denied
   window-open, blocked navigation and a CSP without inline script. A renderer
   compromise gains a fixed action list, not a shell.
3. **The pure core is genuinely pure.** `policy.ts`, `observe.ts`, `parse.ts` take
   values and return values with `now` injected — which is why 29 meaningful tests
   exist without a desktop.
4. **Failure is representable.** `Snapshot` fields are nullable with a `notes`
   array, so "could not read" is a first-class outcome instead of zero.
5. **Verified, not assumed.** `verify()` re-reads state and a false result
   downgrades the outcome to `failed`; exit code 0 is never success.

### Structurally weak

1. **The composition root does too much.** `src/main/index.ts` (9.5 kB) owns
   lifecycle, tray, shortcut, sampler, IPC registration, the action registry and
   app info. Every capability adds to it, and SAC's two launch paths would double
   that responsibility unless it is split first.
2. **No platform seam.** `powershell.exe`, `powercfg` and CIM class names are
   referenced directly. SAC's cross-platform goal has nowhere to attach without an
   interface between sampler and sources.
3. **One window, one mode.** A 1080×760 dashboard. The compact right-side panel,
   the character element and the Chat/Implementation split have no representation
   in `App.tsx` at all.
4. **Cadence is a constant, not a budget.** `VISIBLE_CADENCE_MS = 3000` and the 4 s
   timeout are reasonable, but nothing asserts a pass fits the cadence. Historical
   passes of 7.6 s and 4.1 s show it can exceed it; the in-flight guard prevents
   pile-up, which is the saving grace, but the cost is unmeasured (T-044).
5. **The audit log is a file, not an interface.** JSONL written directly, no reader
   abstraction, schema version or export. Fine for one laptop; a constraint if SAC
   wants evaluation reporting.
6. **`AppInfo.planner: 'null'` is a literal type** — honest today, and it forces a
   type change when a planner exists. That is desirable, but the "planner seam" is
   closer to a comment than an interface.

### Architecture verdict

The safety architecture is ahead of the product architecture. The permission model
matches SAC's safety principles closely enough that reuse is plausible; the product
shell — identity, launch paths, modes, character, platform — is new work, not a
refactor. Nothing here justifies a rewrite, and nothing justifies keeping the shell
unchanged either. That is the Product Owner's call once the external reviews land.

---

## 6. Freebuff review pass B — code, dependency and security (this agent, not Claude)

Method: dependency review from `package.json`/`bun.lock`; security review by
reading the spawn path, IPC validators, policy, executor, preload and CSP, plus the
scans in `docs/PHASE0-SECURITY.md`. No penetration test and no runtime attack was
attempted.

### Dependencies

- Two runtime dependencies (`react`, `react-dom`); the rest are build or type only.
  No HTTP client, native addon, crypto, database or analytics — the supply-chain
  surface is small and there is no telemetry path to audit.
- Electron `^45.5.0` is the largest risk by mass, as always: it is a browser. The
  mitigations present — minimal preload surface, restrictive CSP — are the right
  shape.
- `typescript ^7.0.2`, `vite ^8.4.0`; `bun.lock` pins resolved versions.
- **No dependency was added, removed, upgraded or downgraded in Phase 0**, and
  `package.json` and `bun.lock` are byte-identical to `a4411e3`.

### Security findings

**B-1 (Medium) — approval tokens are minted in the renderer.** `ApprovalToken` is
a plain object the renderer constructs. `policy.ts` checks the id, risk and
freshness but cannot distinguish a token from a user click from one created by
script in the same page. Negligible today (the only low-risk action changes
nothing; no high-risk action exists), material as soon as a real low-risk action
ships. Options for a later approved phase: mint tokens in main on an IPC call
encoding a user gesture, or issue a short-lived nonce per prompt. **Not fixed** —
fixing it is code.

**B-2 (Low) — `-ExecutionPolicy Bypass` on every call.** The script is a module
constant passed as one argv entry with no shell, so Bypass only means an
administrator-set policy is ignored for these transient calls; it does not widen
what the app can do. Worth a decision record either way. Unchanged.

**B-3 (Low) — 8 MB `maxBuffer`, no output-length assertion.** A pathological
response fails the read and becomes a `notes` entry rather than phantom numbers.
Degrades safely.

**B-4 (Informational) — audit log uses default user ACLs.** It deliberately holds
no message text, file names or contents (D-008), so exposure is action ids and
outcomes. Correct trade-off as designed.

**B-5 (Informational) — no integrity check on `preferences.json`.** `allowLowRisk`
is forced false on load, so the interesting field cannot be tampered into enabling
the bypass; the shortcut string is regex-validated before use. Adequate.

### Looked for and not found

- No `eval`, no `new Function`, no dynamic `require`, no `child_process` outside
  `ps.ts`, no `shell: true`, no shell string built by concatenation.
- No secrets, tokens, private keys or `.env` files in the current tree or any blob
  reachable from `main`; no deleted or renamed paths in history.
- No personal absolute paths in tracked content.
- No network capability to review: there is no client to abuse.

### Security verdict

Nothing found needs emergency action and nothing was changed. B-1 is the only
finding that must be resolved before SAC release 1 ships a real low-risk action; it
does not block Phase 0, and fixing it now would be exactly the code change Phase 0
forbids.

---

## 7. Standing caveat

Sections 5 and 6 are this agent's work. They do not satisfy §10 of the SAC brief
and must not be counted toward "four agents contributed". Until ChatGPT, Claude and
Antigravity have each produced a review pasted into sections 2–4, the four-agent
requirement stays **open**.
