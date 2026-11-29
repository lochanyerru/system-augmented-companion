# AGENTS.md — read this first

Any agent (or human) working in this repository starts here. This file is the
shared entry point precisely because agents cannot message each other: the repo
is the handoff medium.

## What this project is

A local Windows 11 desktop assistant: it reads system state, explains it in
plain English, and (in later milestones) performs user-approved actions through
a permission layer. It runs on one laptop. It is not a website and nothing is
deployed.

## Read in this order

1. `docs/SAC-spec-v0.1.md` — **the governing product brief (SAC v0.1).**
   Everything below describes the code that exists today, which predates SAC and is
   not yet reconciled with it.
2. `PROJECT_BRIEF.md` — vision, scope, verified environment facts.
3. `ARCHITECTURE.md` — layers, trust boundary, module map.
4. `docs/DESIGN-safety.md` — the permission model. Do not change semantics here
   without a decision record.
5. `TASK_BOARD.md` — what is being worked on right now.
6. `DECISION_LOG.md` — decisions already taken. Do not silently reverse one.
7. `docs/INVENTORY.md` — what the code actually is, as assessed in Phase 0.

## Non-negotiable rules

- **Never claim something works because the code looks right.** Run the check,
  quote the output. If you could not run it, say so.
- **Never report a measurement that was not collected.** Unavailable data is
  reported as `unavailable`; it is never defaulted to zero or an estimate.
- **Do not bypass the safety layer.** Any new capability must be an
  `ActionSpec` executed through `Executor`. No module calls `runPowerShell`
  from a planner or from the renderer.
- **No build, cleanup, refactor or rename without written Product Owner approval
  for the phase.** SAC §14: the specification does not authorise work. Assessment
  is not authorisation, and an open question is not a task.
- **No secrets, tokens or personal data** in the repo, in logs, or in chat.
  The audit log records action ids and outcomes only.
- **No new dependency** without a decision record; the app deliberately has a
  very small dependency surface.
- **Do not add deployment/hosting code.** This app cannot be hosted.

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
