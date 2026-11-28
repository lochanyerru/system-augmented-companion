import type { ActionSpec, ApprovalToken, AuditRecord } from '../../shared/actions'
import type { ActionResult } from '../../shared/ipc'
import type { AuditLog } from './audit'
import { decidePolicy } from './policy'

/**
 * The only place in the app that performs an action.
 *
 * Flow: decide → (skip, or) run → read state back via `verify` → audit → report.
 * Because every action funnels through here, the audit trail cannot be bypassed
 * by adding a feature somewhere else.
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
  allowLowRisk?: () => boolean
  now?: () => number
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

  async attempt(id: string, token?: ApprovalToken): Promise<ActionResult> {
    const now = this.options.now?.() ?? Date.now()
    const action = this.find(id)

    if (!action) {
      const record: AuditRecord = {
        ts: new Date(now).toISOString(),
        actionId: id,
        risk: 'unknown',
        decision: 'deny',
        approvedBy: 'none',
        outcome: 'skipped',
        verified: false,
        detail: 'no such action'
      }
      await this.audit.append(record)
      return { actionId: id, decision: 'deny', reason: 'no such action', outcome: 'skipped', verified: false, detail: 'no such action' }
    }

    const decision = decidePolicy(action, {
      approval: token ?? null,
      now,
      allowLowRisk: this.options.allowLowRisk?.() ?? false
    })

    if (decision.decision !== 'allow') {
      const record: AuditRecord = {
        ts: new Date(now).toISOString(),
        actionId: action.id,
        risk: action.risk,
        decision: decision.decision,
        approvedBy: 'none',
        outcome: 'skipped',
        verified: false,
        detail: decision.reason
      }
      await this.audit.append(record)
      return {
        actionId: action.id,
        decision: decision.decision,
        reason: decision.reason,
        outcome: 'skipped',
        verified: false,
        detail: decision.reason
      }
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

    const record: AuditRecord = {
      ts: new Date(now).toISOString(),
      actionId: action.id,
      risk: action.risk,
      decision: 'allow',
      approvedBy: decision.reason === 'read-only action: changes nothing' ? 'policy' : 'user',
      outcome,
      verified,
      detail
    }
    await this.audit.append(record)

    return {
      actionId: action.id,
      decision: 'allow',
      reason: decision.reason,
      outcome,
      verified,
      detail
    }
  }
}
