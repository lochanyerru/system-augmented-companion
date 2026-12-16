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
3. **Policy** — `decidePolicy(spec)` is pure. In the first release it permits
   only `read` actions; every `low` or `high` action is refused.
4. **Executor** — the only code in the app permitted to spawn a process or touch
   state. It must durably record an allowed attempt before running it, then append
   a completion event with the result and verification status.
5. **Audit** — JSONL event records. Allowed attempts have a `started` and a
   `completed` event sharing an attempt id; refused attempts have one completed
   event. A started event without completion means the process may have stopped
   before the outcome was recorded (D-008).

## Decisions the policy can return

| Decision | Meaning |
| --- | --- |
| `allow` | A known read-only action |
| `needs-approval` | A `low` or `high` action, which is unavailable in this release |
| `deny` | Unknown action or unrecognised risk level |

Default deny. An action whose risk level is not in the known set is denied rather
than assumed safe, and a missing or malformed spec is denied.

## First-release authorisation boundary

This release is strictly read-only. There is no approval route for `low` or
`high` actions, and the renderer-facing API accepts only an action id. It does
not accept an approval token, timestamp, risk assertion or typed-confirmation
field.

The IPC handler ignores additional arguments rather than forwarding them. The
executor calls the policy without any renderer-supplied approval material.
Consequently, a fabricated object passed as an extra renderer argument cannot
authorise an action. Every non-read action returns `needs-approval` /
`skipped`, is audited, and does not call its `run` function. If an audit write fails,
the executor reports the logging failure rather than silently treating it as saved.

The obsolete `allowLowRisk` preference is not consulted by the executor. No
preference or renderer message can enable system-changing actions in this
release.

A future action-capable update must design and implement a main-process-owned
confirmation flow before any non-read action can be enabled. The trusted main
process must create the approval after the user reviews the exact action and
preview; the grant must be bound to the approved operation and must not be a
plain object minted by the renderer. That future mechanism is not implemented
by this release.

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

The demo action's only purpose is to prove the refusal path: attempting it must
yield `needs-approval`/`skipped` and leave a completed audit event. Sending extra
renderer arguments or fabricated approval-shaped data must not change that
result.

## Audit content limits

Records contain the action id, risk, decision, reason, outcome, verification and
a short detail. They never contain command-bar input, file names the user typed,
or file contents, so the log can be shared without leaking personal data.
Rotation: 5 MB, 5 files.
