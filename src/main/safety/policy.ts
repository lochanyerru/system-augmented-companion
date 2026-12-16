import type { ActionSpec, PolicyDecision } from '../../shared/actions'

/**
 * First-release policy. This build is strictly read-only:
 * - read actions may run;
 * - every non-read action is blocked;
 * - no approval material supplied by the renderer can authorise execution.
 *
 * A future action-capable update must introduce a main-process-owned
 * confirmation mechanism before enabling any state-changing action.
 */

export interface PolicyContext {
  now: number
}

const RISK_LEVELS: ReadonlySet<string> = new Set(['read', 'low', 'high'])

export function decidePolicy(spec: ActionSpec | null | undefined, _ctx: PolicyContext): PolicyDecision {
  if (!spec || !spec.id) {
    return { decision: 'deny', reason: 'unknown action: nothing was executed' }
  }

  if (!RISK_LEVELS.has(spec.risk)) {
    return { decision: 'deny', reason: `action ${spec.id} declares an unrecognised risk level` }
  }

  if (spec.risk === 'read') {
    return { decision: 'allow', reason: 'read-only action: changes nothing' }
  }

  return {
    decision: 'needs-approval',
    reason: `${spec.risk}-risk action ${spec.id} is unavailable in this read-only release; no changes were made`
  }
}
