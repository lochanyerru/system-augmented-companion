# Test Plan

**Status:** awaiting phase approval — describes the existing tests, commits to no new ones.

## Purpose

What is tested, how, and what is deliberately not tested. Kept separate from the
test files so that a missing test is visible as a plan gap rather than invisible.

## Current coverage (as it exists today)

- `tests/policy.test.ts` — 11 cases over the pure policy gate: risk tiers, token
  binding to id and risk, expiry, future timestamps, typed confirmation, the
  low-risk preference never covering high risk.
- `tests/observe.test.ts` — 9 cases over threshold evaluation: sustained vs single
  CPU spikes, memory thresholds, per-volume disk thresholds, battery wear and
  charge, unreadable values surfaced as notes, startup count.
- `tests/parse.test.ts` — 9 cases over PowerShell JSON parsing and coercion: BOM,
  banner noise, empty output, unparseable output, null preserved as null.

29 tests, all pure, all passing. Verification output is in
`docs/PHASE0-VERIFICATION.md`.

## Known gaps

- No test for the executor, audit rotation, IPC validators or the sampler loop.
- No integration or end-to-end test; the window has never been driven
  programmatically.
- No test asserts that a sampling pass completes within its cadence (T-044).

## Owner

Team Lead. Any new test category needs Product Owner approval, because the brief
authorises assessment only.
