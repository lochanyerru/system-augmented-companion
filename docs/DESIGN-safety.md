# Design — Safety

The safety layer exists so that the ability to act can be added later without
ever giving an action a direct path to the machine. In v1 it executes no `low`
or `high` action; it is here to be *proved* before it is trusted.

## The chain

```
Planner ──► ActionSpec[] ──► policy (pure) ──► executor ──► verify ──► audit
(intents)                    (decision)      (only spawner)
```

1. **Planner** — today the deterministic command bar. It can only propose action
   ids; it has no reference to the executor and cannot run anything.
2. **ActionSpec** — id, title, description, `risk` (`read` | `low` | `high`),
   a preview of exactly what will change, and whether it is undoable.
3. **Policy** — `decidePolicy(spec, ctx)` is pure: no I/O, no clock reads beyond
   the `now` passed in. Same inputs, same decision.
4. **Executor** — the only code in the app permitted to spawn a process or touch
   state. It audits before and after, and records whether the effect was
   verified.
5. **Audit** — JSONL, one record per attempt, including refusals (D-008).

## Decisions the policy can return

| Decision | Meaning |
| --- | --- |
| `allow` | Read-only, or an action you approved with a valid token |
| `needs-approval` | A `low` or `high` action without approval |
| `deny` | Unknown action, unknown risk level, mismatched or expired token |

Default deny. An action whose risk level is not in the known set is denied rather
than assumed safe, and a missing or malformed spec is denied.

## Approval tokens

An approval is bound to **one** action id **and** the risk level it was granted
for, and expires 120 s after issue. A token for `demo.noop-change` cannot be
replayed on another action, and a token issued for a `low` action cannot be
lifted to cover a `high` one. Tokens dated in the future are rejected alongside
expired ones so a clock change cannot create a permanent grant.

`high` risk requires the user to type the action id as `confirmText` on top of
approval.

## Preferences

`allowLowRisk` exists in the store but is **forced false** and is not exposed as
a toggle in v1. `high` risk can never be allowed by preference — only by a fresh
typed approval.

## Never auto-elevate (D-006)

No `runas`, no UAC request, no elevated self-restart. An action that needs
administrator rights is either `high` (refused in v1) or reported to the user as
a step to perform themselves.

## Success is verified, not assumed

Exit code 0 is not success. A mutating action must supply a `verify` step that
re-reads the affected state and returns whether the intended change is actually
present. The audit record stores `verified: true | false`, so "it said it worked"
and "it worked" stay distinguishable.

No rollback is promised unless the pre-state was recorded and is re-verified
after the undo — the spec carries `undoable` for exactly that reason.

## What v1 registers

| Id | Risk | Effect |
| --- | --- | --- |
| `read.startup-list` | read | Lists startup entries; changes nothing |
| `demo.noop-change` | low | Performs no change; exists to exercise the gate |

The demo action's only purpose is to prove the refusal path: attempting it
without approval must yield `needs-approval`/`skipped` and leave an audit row.

## Audit content limits

Records contain the action id, risk, decision, reason, outcome, verification and
a short detail. They never contain command-bar input, file names the user typed,
or file contents, so the log can be shared without leaking personal data.
Rotation: 5 MB, 5 files.
