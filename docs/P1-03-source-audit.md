# P1-03 — Existing source audit

**Branch:** `phase-1/v1-foundation-2026-12-16`  
**Audit date:** 2026-12-16  
**Method:** Static inspection of the source and existing tests on this branch.  
**Execution status:** The Windows application and Bun test suite were not run during this audit. Findings below are source-level observations and must be reproduced with regression tests before being marked fixed or verified.

## Summary

The prototype has a useful local telemetry and safety foundation, but several behaviours should be corrected before extending it into SAC's first release. The two most important safeguards are: never let a renderer-generated approval token authorise an operation, and never treat an unmeasured system value as a real zero.

No application source code or tests were changed as part of this audit.

## Findings

### F-01 — Approval tokens can be forged by the renderer
**Implementation progress (2026-12-16):** The first-release code path has now been changed so the renderer API accepts only an action id, IPC ignores additional approval-shaped arguments, and the policy blocks every non-read action. A regression test was added at `tests/executor.test.ts` to pass a forged legacy second argument and assert the action does not run. This is an implementation change only; local typecheck, tests and build are still pending. F-01 is not considered verified until those checks pass.


**Severity:** Blocker before any real system-changing action is introduced  
**Evidence:** `src/main/ipc/handlers.ts` accepts a token argument from the renderer and `sanitiseToken()` only checks its shape. `src/main/safety/policy.ts` accepts an approval when the supplied action id, risk, timestamp and (for high risk) confirmation text match. The timestamp and all other token fields are supplied by the renderer.  
**Impact:** A compromised renderer or a direct IPC invocation can construct a fresh-looking token and satisfy the policy. The current prototype has no real system-changing action enabled, so this is not evidence of a currently exposed destructive action. It is a hard blocker before adding one.  
**Required direction:** Approval must be created and owned by the trusted main process after a genuine user confirmation event. Bind it to one action, risk, exact parameters/preview and short expiry. Do not trust a renderer-supplied timestamp or a plain object as proof of approval.  
**Regression tests:** (1) renderer-supplied fabricated token is rejected; (2) approval issued by main for action A cannot approve action B; (3) token cannot be reused after expiry or after its one permitted use; (4) changing the action parameters after approval invalidates the approval.

### F-02 — Missing disk free-space value is converted to zero

**Severity:** High — inaccurate device information  
**Evidence:** `src/main/telemetry/sources.ts`, `readLive()`, maps `FreeSpace` using `toNumber(disk.FreeSpace) ?? 0`. A disk with a valid size but missing/unreadable free-space field is retained with `freeBytes: 0`.  
**Impact:** SAC can report that a drive has no free space and trigger a low-space warning even though Windows did not provide a free-space measurement. This violates the rule that unavailable is not zero.  
**Required direction:** Preserve unknown free space as `null` (and update the shared type and display logic accordingly), or reject the incomplete volume and add a clear unavailability note. Do not silently create a zero.  
**Regression tests:** (1) valid size + missing free space is not displayed as 0 bytes free; (2) explicit 0 free bytes remains a valid measurement; (3) missing total size is not presented as a usable volume.

### F-03 — System details substitute zero for missing hardware values

**Severity:** Medium — misleading device information  
**Evidence:** `src/main/telemetry/sources.ts`, `readSystem()`, uses `toNumber(raw.cpuCores) ?? 0` and `totalMemoryBytes ?? 0`. The shared `SystemInfo` type requires numbers, so the UI cannot distinguish missing values from real zero values.  
**Impact:** An unavailable CPU-core or memory-total measurement is represented as zero rather than unavailable.  
**Required direction:** Make these readings nullable or use an explicit availability/error representation. Update the UI so an unavailable value is labelled as such.  
**Regression tests:** Missing and malformed values remain unavailable; explicit numeric zero is not conflated with missing data.

### F-04 — Startup-entry JSON property casing does not match the mapper

**Severity:** Medium — startup information can be blank or unnamed  
**Evidence:** `STARTUP_SCRIPT` in `src/main/telemetry/sources.ts` selects the PowerShell properties `Name`, `Command` and `Location`. The mapper later reads `item.name`, `item.command` and `item.location`. PowerShell's JSON property names preserve the selected property spelling, while JavaScript property access is case-sensitive.  
**Impact:** The startup list may contain entries with fallback names and empty command/location fields even when Windows returned those fields.  
**Required direction:** Map the actual serialized property names explicitly, or normalise incoming keys at the parsing boundary.  
**Regression tests:** Given representative JSON containing `Name`, `Command` and `Location`, all three values are preserved; test both one item and an array of items.

### F-05 — Executor treats a missing verification callback as verified success

**Severity:** Blocker before any mutating action is introduced  
**Evidence:** `src/main/safety/executor.ts` initialises `verified = true` and only changes it when an optional `result.verify` function is present and fails/throws. `RegisteredAction.run()` does not require verification for a mutating action.  
**Impact:** A future system-changing action could return success without proving that the intended state change actually occurred. This conflicts with the documented safety principle that an exit code or action response is not proof of success.  
**Required direction:** Define verification requirements by action risk. Every state-changing action must provide a verifier and must fail closed when verification is absent or inconclusive. Read-only actions can use an explicitly different outcome that does not pretend a state change was verified.  
**Regression tests:** (1) mutating action with no verifier cannot be reported as verified success; (2) verifier false yields failure; (3) verifier throwing yields failure; (4) a successful verifier is the only path to verified mutating success.

### F-06 — Audit-write failure is swallowed and action success can still be returned

**Severity:** High — audit trail can silently be incomplete  
**Evidence:** `src/main/safety/audit.ts`, `AuditLog.append()`, catches filesystem errors and only writes to console. `src/main/safety/executor.ts` does not receive a failure result from append and can return an allowed/executed result even if the audit row was not written. Also, the current executor appends a final record after the attempt; this does not match the design document's stronger statement that attempts are audited before and after execution.  
**Impact:** A later action-capable release could modify the device while the expected audit record is missing.  
**Required direction:** Make audit append report success/failure. Decide and document the fail-closed policy before enabling any state-changing action; at minimum, a mutating operation must not begin unless its required pre-execution audit record is durable, and its final outcome must report an audit failure distinctly.  
**Regression tests:** (1) write failure is surfaced to the caller; (2) a mutating operation does not start if its required pre-audit write fails; (3) post-attempt audit failure is visible and never silently reported as a fully recorded success.

### F-07 — Source mapping coverage is too thin

**Severity:** Medium — regression risk  
**Evidence:** Existing `tests/parse.test.ts` covers generic JSON and coercion helpers, but does not test the application-specific PowerShell-to-domain mapping in `readSystem()`, `readLive()` or `readStartup()`.  
**Impact:** The existing tests can pass while real field names are mapped incorrectly or missing values become fabricated readings.  
**Required direction:** Extract pure mapping functions from the PowerShell transport. Test representative Windows-shaped JSON fixtures, including casing, missing fields, null values, single-object and array responses. Keep the actual PowerShell calls outside unit tests.

## Recommended correction order

1. F-01: close the forged-approval path before any future mutating action can be considered.
2. F-05 and F-06: make verification and audit outcomes truthful and fail-closed for any future mutating action.
3. F-02 and F-03: preserve unavailable telemetry instead of substituting zero.
4. F-04: correct startup property mapping.
5. Add pure mapping tests so future telemetry expansion does not reintroduce these defects.

## Verification checklist for completion

- Regression tests reproduce each finding before the fix.
- Tests pass after each correction.
- `bun run typecheck` passes.
- `bun test` passes, with the full test count reported.
- `bun run build` passes.
- Relevant Windows runtime checks verify actual PowerShell JSON property casing and real readings.
- No real mutating action is added as part of this task.
- Any item not run is explicitly marked unverified.

**Current result:** Audit findings documented; no source fix is claimed. P1-03 remains in progress until regression tests and corrections are implemented and verified.
