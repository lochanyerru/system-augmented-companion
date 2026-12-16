# AGENTS.md — read this first

Any agent (or human) working in this repository starts here. This file is the
shared entry point precisely because agents cannot message each other: the repo
is the handoff medium.

## What this project is

SAC is a Windows-first, character-based system companion. The first release
is a chatbot with read-only system awareness. It explains real device readings
in plain language; it does not perform system-changing actions. The optional
cloud language model uses the user's own API key and cannot control the OS.

## Read in this order

1. `docs/SAC-v1-first-release-scope.md` — **the governing first-release scope and build plan.**
2. `docs/SAC-spec-v0.1.md` — the wider product vision; it does not authorise
   every future capability for the first release.
3. `PROJECT_BRIEF.md` — prototype baseline, verified environment facts.
4. `ARCHITECTURE.md` — layers, trust boundary, module map.
5. `docs/DESIGN-safety.md` — the permission model. Do not change semantics here
   without a decision record.
6. `TASK_BOARD.md` — what is being worked on right now.
7. `DECISION_LOG.md` — decisions already taken. Do not silently reverse one.
8. `docs/INVENTORY.md` — what the code actually is, as assessed in Phase 0.

## Non-negotiable rules

- **Never claim something works because the code looks right.** Run the check,
  quote the output. If you could not run it, say so.
- **Never report a measurement that was not collected.** Unavailable data is
  reported as `unavailable`; it is never defaulted to zero or an estimate.
- **Do not bypass the safety layer.** Any new capability must be an
  `ActionSpec` executed through `Executor`. No module calls `runPowerShell`
  from a planner or from the renderer.
- **No build, cleanup, refactor or rename outside the agreed first-release
  scope and approved task sequence.** A product vision or backlog item is not
  authorisation. Obtain written Product Owner approval for material changes
  beyond the agreed first-release boundary.
- **No secrets, tokens or personal data** in the repo, in logs, or in chat.
  The audit log records action ids and outcomes only.
- **No new dependency** without a decision record; the app deliberately has a
  very small dependency surface.
- **Do not add deployment/hosting code.** This is a local desktop application.
- The language model is text-only in the first release and must never call the OS executor.
- Do not send device context to a cloud model without the approved user-consent flow.
- Never put provider credentials in renderer code, source control or logs.

## Workflow

1. Pick a task id from `TASK_BOARD.md` and move it to In Progress.
2. Work in small, reviewable steps; keep the tree typechecking.
3. Run `bun run typecheck && bun test` before claiming completion.
4. Move the task to Review, and append to `CHANGELOG.md` under *Unreleased*.
5. Record anything that changes scope, security or cost in `DECISION_LOG.md`.

## Commands

```bash
bun install          # dependencies
bun run dev          # Electron app with hot reload
bun run typecheck    # tsc --noEmit
bun test             # unit tests (pure logic only)
bun run build        # production bundle into out/
bun run icon         # regenerate assets/icon.png
```

## Style

- TypeScript strict; no `any` in new code without a comment explaining why.
- Pure logic (policy, observation rules, parsing) lives apart from I/O so it can
  be unit-tested without a desktop.
- Comments explain *why* a constraint exists, not what the line does.
