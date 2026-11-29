# Phase 0 — Independent Assessments

The Phase 0 brief requires four contributing assessments: Freebuff (inventory and
coordination), ChatGPT (architecture), Claude (independent code, dependency and
security review) and Antigravity (module mapping and feasibility).

**Status of that requirement: PARTIALLY MET — one of three external assessments
received.** Freebuff produced the inventory and two of its own review passes.
ChatGPT's architecture assessment was contributed on 2026-11-29 and is reproduced
verbatim in section 2. Claude and Antigravity have not contributed; their slots stay
empty on purpose. Read the next paragraph before treating anything here as a
completed four-agent review.

## Why two sections are still empty

SAC v0.1 §13 forbids claiming a review happened without evidence of it. This
agent has no channel to Claude or Antigravity, so it cannot obtain their findings.
Writing plausible text under their names would be fabrication and would defeat the
purpose of independent review — the disagreements between independent reviewers are
the value. Those two sections remain stubs for the Product Owner to paste real
output into, with the date and prompt used.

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

## 2. Architecture assessment — ChatGPT

Contributed by ChatGPT, supplied by the Product Owner on 2026-11-29 and reproduced
below without edits. The prompt text was not supplied with the contribution, so the
prompt cannot be recorded. Nothing in this section was written or corrected by this
agent; formatting of the pasted document, including its own title heading, is left
as received so later comparison against the original stays meaningful.

---

# Architecture Assessment — ChatGPT

**Project:** System Augmented Companion (SAC)  
**Phase:** 0 — Existing Application Assessment  
**Assessment type:** Independent architecture assessment  
**Evidence basis:** SAC Master Specification v0.1, Phase 0 report supplied by Freebuff, and previously agreed product requirements.

### Scope limitation

This assessment is based on the supplied report and product requirements. The repository source code has not been independently inspected in this assessment. It is not a substitute for a source-level security or code review.

### Findings

**1. Existing architecture has reusable components**

The Electron foundation, telemetry, IPC, memory, safety policy, executor, verification and audit layers are potential foundations for SAC.

Recommendation: Preserve these components as candidates for reuse. Do not assume they are production-ready merely because the current tests pass.

**2. The existing application does not yet implement the SAC product**

The reported application lacks:
- A functioning Chat mode and model provider.
- The separate floating chibi character.
- The two launch presentations.
- The SAC dashboard experience.
- Mobile implementation.
- Production packaging and distribution.

The existing application is therefore a technical foundation, not a completed version of SAC.

**3. Approval-token architecture is a security blocker**

The report identifies approval tokens being minted in the renderer.

The renderer must not be trusted to issue its own execution authorization.

Recommendation:
- Move approval-token creation and validation into the trusted main process.
- Bind each approval to a specific action and its parameters.
- Use expiry and one-time-use protection.
- Validate the IPC sender and the action's current policy.
- Require explicit user confirmation through a trusted approval flow.
- Verify the resulting device state after execution.

This must be addressed before any real high-impact or device-changing action is released.

**4. Cross-platform architecture needs separation**

The current Windows telemetry depends on Windows-specific facilities such as CIM and PowerShell.

Recommendation: Create platform-specific capability adapters behind shared interfaces. The assistant's conversation experience can be shared, but Windows, Android, iOS and other platforms must expose only the device operations they actually support.

Do not finalize the mobile framework before the first mobile platform and its capabilities are decided.

**5. Keyboard shortcut behaviour remains unresolved**

The reported global shortcut registration failure is significant.

The architecture must distinguish:
- An operating-system launch shortcut that can start SAC when it is not running.
- An application-registered global hotkey that requires an active background process.

Choose the implementation only after testing the intended Windows behaviour. Do not introduce an always-running background service without an explicit product decision.

**6. Telemetry performance needs further validation**

The reported sampler timings are historical evidence, not a fresh performance benchmark.

Before release, measure:
- Cold-start latency.
- Steady-state sampling cost.
- UI responsiveness.
- Resource consumption while the panel is open.
- Behaviour when the application is hidden.

Do not assume that the existing sampling cadence is suitable for the final companion experience.

**7. Current test results do not establish runtime readiness**

The 29 passing tests and successful bundle establish useful baseline evidence. They do not prove:
- Window launch behaviour.
- IPC correctness under real application execution.
- Shortcut registration.
- Device-action authorization.
- Character and panel integration.
- Cross-platform functionality.

A separate runtime and integration test plan is required.

**8. User data and personalization need explicit boundaries**

Application history, conversation memory and device activity can reveal sensitive information.

The architecture should establish user control over:
- Which information is collected.
- Which information is retained.
- Where it is stored.
- Whether it is synchronized.
- How it is exported and deleted.

### Architecture recommendation

Retain the existing application as a reusable technical starting point, but do not commit to preserving its current overall structure.

Before implementation, the team should produce:
1. A revised platform-independent architecture.
2. A desktop architecture and launch-flow design.
3. A mobile architecture proposal.
4. An AI provider and model integration design.
5. A trusted action authorization design.
6. A data and memory privacy design.
7. A feature-by-feature reuse, modification or replacement assessment.

### Conclusion

The existing codebase appears to contain valuable reusable infrastructure. It is not yet the SAC product defined in v0.1.

The next architectural milestone should be a complete design review, not immediate feature development.

**Status:** Architecture review contributed by ChatGPT, based on the supplied evidence. No source-code changes or implementation authorization.

---

### 2.1 Cross-check against the Freebuff evidence

Recorded so the contribution is not read in isolation. This is not a rebuttal and
changes no finding above.

**Independent agreement.** ChatGPT's item 3 describes the renderer-minted approval
token, which is finding B-1 in section 6, reached from the same report. Its item 2
matches the gap list in `docs/INVENTORY.md`. Its item 6 matches the timings caveat
in `docs/PHASE0-VERIFICATION.md` and the historical labelling of 7,596 ms and
4,117 ms. Its item 7 matches that document's "what these checks prove — and what
they do not". Agreement reached from a document rather than the source is weaker
evidence than agreement from independent inspection, and is recorded as such.

**Recommendation beyond this phase.** ChatGPT asks for seven design documents
before implementation. None is in Phase 0's scope, and none is authorised. They
join T-041 (revised architecture) as Phase 1 candidates, not Phase 0 work.

**One precedence note.** Item 5 and item 4 both depend on answers that do not yet
exist: the shortcut is untested, and mobile targets are among the five open
questions in SAC v0.1 §18. The assessment's own advice — do not finalise the mobile
framework before the first target is chosen — is the same constraint already
recorded, so the recommendation cannot be acted on until the Product Owner answers
§18.

**Limitation carried forward.** Because the source was not inspected, the
assessment cannot confirm or refute findings that need code (B-2 through B-5), and
its statement that layers are "potential foundations for reuse" is a judgement from
the report, not a verification of them.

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

Section 2 is ChatGPT's work, supplied by the Product Owner and reproduced without
edits. Sections 5 and 6 are this agent's own work and do not satisfy §10 of the SAC
brief; they must not be counted toward "four agents contributed". With ChatGPT
received, two external slots remain. Until Claude and Antigravity have each produced
a review pasted into sections 3–4, the four-agent requirement stays **open**.
