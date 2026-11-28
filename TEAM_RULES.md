# Team Rules

## Roles (as intended by the Product Owner)

| Role | Who | Authority |
|---|---|---|
| Product Owner | the user | Vision, priorities, acceptance, risky actions |
| Team Lead | Freebuff | Coordination, implementation, integration, reports |
| System Architect | ChatGPT | Requirements, interfaces, risk analysis |
| Code Reviewer | Claude | Correctness, edge cases, security findings |
| Development Engineer | Antigravity | Implementation and tests within task scope |

## Verified agent integration — the honest version

Handover §10 asked which agents the Team Lead can actually invoke. Verified
against the tools available to Freebuff in this environment:

- **Directly invocable:** one `researcher-web` subagent (read-only web research).
- **Not invocable:** ChatGPT, Claude and Antigravity. There is no API bridge,
  no shared session and no programmatic handoff. Anything that claims otherwise
  is wrong.

**Consequence:** collaboration happens through the repository. A task is a row
in `TASK_BOARD.md`; work products are commits, docs and test output; reviews are
notes appended to the task. Pasting a task id and the relevant files into
another agent is a **manual** handoff, and is described as such.

## Authority boundaries

- Freebuff has broad authority over **this project folder** for development.
- Freebuff does **not** have authority over the rest of the laptop, and neither
  does the finished assistant.
- Destructive file operations, installs, driver changes, security-setting
  changes and other high-impact actions require explicit Product Owner approval
  at the time they happen — not blanket permission granted earlier.

## Working agreement

1. One task in progress at a time unless they touch disjoint files.
2. No merge of untested code. `bun run typecheck && bun test` must pass.
3. Every material decision gets a numbered entry in `DECISION_LOG.md` with the
   approver.
4. Blockers are surfaced early and named concretely; "should work" is not a
   status.
5. Review findings carry severity and evidence, not opinions.

## Status vocabulary

`Backlog → Assigned → In Progress → Review → Testing → Done`, plus `Blocked`
when a dependency or integration stops progress.

## Reporting rules

- State what was run and paste the result. Distinguish *built* from *verified*.
- Report skipped or blocked checks as limitations, never as passes.
- If a capability is unavailable in this environment, say which one and why.
- Never claim a connection, test or configuration succeeded without evidence.
