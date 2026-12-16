import { randomUUID } from 'node:crypto'
import type { ActionSpec, AuditRecord } from '../../shared/actions'
import type { ActionResult } from '../../shared/ipc'
import type { AuditLog } from './audit'
import { decidePolicy } from './policy'

/**
 * The only place in the app that performs an action.
 *
 * Allowed attempts are durably marked started before execution and completed
 * afterwards. A leftover started record means the process may have stopped
 * before it could record an outcome.
 */

export interface ActionRunOutcome {
  detail: string
  /** Re-reads real state to confirm the change; absent means "nothing to verify". */
  verify?: () => Promise<boolean>
}

export interface RegisteredAction extends ActionSpec {
  run: () => Promise<ActionRunOutcome>
}

export interface ExecutorOptions {
  now?: () => number
  createAttemptId?: () => string
}

export class Executor {
  constructor(
    private readonly actions: RegisteredAction[],
    private readonly audit: AuditLog,
    private readonly options: ExecutorOptions = {}
  ) {}

  list(): ActionSpec[] {
    return this.actions.map(({ run: _run, ...spec }) => spec)
  }

  find(id: string): RegisteredAction | undefined {
    return this.actions.find((action) => action.id === id)
  }

  async attempt(id: string): Promise<ActionResult> {
    const now = this.options.now?.() ?? Date.now()
    const attemptId = this.options.createAttemptId?.() ?? randomUUID()
    const action = this.find(id)

    if (!action) {
      const detail = 'no such action'
      const record: AuditRecord = {
        attemptId, stage: 'completed',
        ts: new Date(now).toISOString(),
        actionId: id, risk: 'unknown', decision: 'deny',
        approvedBy: 'none', outcome: 'skipped', verified: false, detail
      }
      try {
        await this.audit.append(record)
      } catch (error) {
        return this.auditFailure(id, 'deny', 'skipped', false, detail, error)
      }
      return { actionId: id, decision: 'deny', reason: detail, outcome: 'skipped', verified: false, detail }
    }

    const decision = decidePolicy(action)
    if (decision.decision !== 'allow') {
      const record: AuditRecord = {
        attemptId, stage: 'completed',
        ts: new Date(now).toISOString(),
        actionId: action.id, risk: action.risk, decision: decision.decision,
        approvedBy: 'none', outcome: 'skipped', verified: false, detail: decision.reason
      }
      try {
        await this.audit.append(record)
      } catch (error) {
        return this.auditFailure(action.id, decision.decision, 'skipped', false, decision.reason, error)
      }
      return {
        actionId: action.id, decision: decision.decision, reason: decision.reason,
        outcome: 'skipped', verified: false, detail: decision.reason
      }
    }

    const started: AuditRecord = {
      attemptId, stage: 'started',
      ts: new Date(now).toISOString(),
      actionId: action.id, risk: action.risk, decision: 'allow',
      approvedBy: 'policy', outcome: 'skipped', verified: false,
      detail: 'attempt recorded; execution has not yet been confirmed'
    }

    try {
      await this.audit.append(started)
    } catch (error) {
      return this.auditFailure(
        action.id, 'error', 'skipped', false,
        'Action was not run because its start could not be recorded', error
      )
    }

    let detail: string
    let verified = true
    let outcome: 'executed' | 'failed' = 'executed'

    try {
      const result = await action.run()
      detail = result.detail
      if (result.verify) {
        try {
          verified = await result.verify()
        } catch (error) {
          verified = false
          detail = `${detail}; verification threw: ${error instanceof Error ? error.message : String(error)}`
        }
      }
      if (!verified) {
        outcome = 'failed'
        detail = `${detail}; the system did not confirm the change`
      }
    } catch (error) {
      outcome = 'failed'
      verified = false
      detail = error instanceof Error ? error.message : String(error)
    }

    const completed: AuditRecord = {
      attemptId, stage: 'completed',
      ts: new Date(this.options.now?.() ?? Date.now()).toISOString(),
      actionId: action.id, risk: action.risk, decision: 'allow',
      approvedBy: 'policy', outcome, verified, detail
    }

    try {
      await this.audit.append(completed)
    } catch (error) {
      return this.auditFailure(
        action.id, 'allow', outcome, verified,
        `${detail}; action outcome exists, but its completion record could not be saved`, error
      )
    }

    return { actionId: action.id, decision: 'allow', reason: decision.reason, outcome, verified, detail }
  }

  private auditFailure(
    actionId: string,
    decision: string,
    outcome: string,
    verified: boolean,
    detail: string,
    error: unknown
  ): ActionResult {
    const message = error instanceof Error ? error.message : String(error)
    return {
      actionId, decision: 'error', reason: 'audit write failed',
      outcome, verified,
      detail: `${detail}; audit write failed: ${message}`
    }
  }
}
