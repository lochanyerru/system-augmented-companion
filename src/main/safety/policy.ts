import type { ActionSpec, PolicyDecision } from '../../shared/actions'

/**
 * First-release policy. This build is strictly read-only:
 * - only explicitly listed read actions may run;
 * - every non-read action is blocked;
 * - no approval material supplied by the renderer can authorise execution.
 *
 * Keep this list in the main process. Adding an ID requires reviewing the
 * implementation registered for that ID, not just its metadata.
 *
 * A future action-capable update must introduce a main-process-owned
 * confirmation mechanism before enabling any state-changing action.
 */

const V1_READ_ONLY_ACTION_IDS: ReadonlySet<string> = new Set([
  'read.startup-list'
])

const RISK_LEVELS: ReadonlySet<string> = new Set(['read', 'low', 'high'])

export function decidePolicy(spec: ActionSpec | null | undefined): PolicyDecision {
  if (!spec || !spec.id) {
    return { decision: 'deny', reason: 'unknown action: nothing was executed' }
  }

  if (!RISK_LEVELS.has(spec.risk)) {
    return { decision: 'deny', reason: `action ${spec.id} declares an unrecognised risk level` }
  }

  if (spec.risk === 'read') {
    if (!V1_READ_ONLY_ACTION_IDS.has(spec.id)) {
      return {
        decision: 'deny',
        reason: `read action ${spec.id} is not enabled in this read-only release; no changes were made`
      }
    }

    return { decision: 'allow', reason: 'approved read-only action: changes nothing' }
  }

  return {
    decision: 'needs-approval',
    reason: `${spec.risk}-risk action ${spec.id} is unavailable in this read-only release; no changes were made`
  }
}
