import type { ActionSpec, ApprovalToken, PolicyDecision } from '../../shared/actions'

/**
 * The policy gate. Pure: same inputs, same decision, no I/O, no clock reads
 * beyond the `now` that is passed in. Every action the app can perform is
 * judged here before anything executes, including read-only ones, so there is
 * exactly one place to reason about permissions.
 */

export interface PolicyContext {
  approval?: ApprovalToken | null
  now: number
  /** How long an approval stays valid after it was issued. */
  tokenTtlMs?: number
  /** Off by default and not exposed as a toggle in v1. */
  allowLowRisk?: boolean
}

export const DEFAULT_TOKEN_TTL_MS = 120_000

const RISK_LEVELS: ReadonlySet<string> = new Set(['read', 'low', 'high'])

export function decidePolicy(spec: ActionSpec | null | undefined, ctx: PolicyContext): PolicyDecision {
  if (!spec || !spec.id) {
    return { decision: 'deny', reason: 'unknown action: nothing was executed' }
  }
  if (!RISK_LEVELS.has(spec.risk)) {
    return { decision: 'deny', reason: `action ${spec.id} declares an unrecognised risk level` }
  }

  if (spec.risk === 'read') {
    return { decision: 'allow', reason: 'read-only action: changes nothing' }
  }

  if (spec.risk === 'low' && ctx.allowLowRisk === true) {
    return { decision: 'allow', reason: 'low-risk actions are permitted by preference' }
  }

  const approval = ctx.approval
  if (!approval) {
    return {
      decision: 'needs-approval',
      reason:
        spec.risk === 'high'
          ? `high-risk action ${spec.id} needs your approval and a typed confirmation of its id`
          : `low-risk action ${spec.id} needs your approval`
    }
  }

  if (approval.id !== spec.id) {
    return { decision: 'deny', reason: 'approval was issued for a different action' }
  }
  if (approval.risk !== spec.risk) {
    return { decision: 'deny', reason: 'approval risk level does not match the action' }
  }

  const ttl = ctx.tokenTtlMs ?? DEFAULT_TOKEN_TTL_MS
  const age = ctx.now - approval.issuedAt
  if (!Number.isFinite(age) || age < 0 || age > ttl) {
    return { decision: 'deny', reason: 'approval has expired; ask again' }
  }

  if (spec.risk === 'high' && approval.confirmText !== spec.id) {
    return { decision: 'deny', reason: 'high-risk action requires typing its id to confirm' }
  }

  return { decision: 'allow', reason: 'approved by you' }
}
