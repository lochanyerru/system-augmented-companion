/** Action metadata and audit shapes. Safe to import from the renderer. */

export type RiskLevel = 'read' | 'low' | 'high'

/**
 * Metadata for one thing the assistant can do. The implementation (`run`) lives
 * in the main process only, so a compromised or buggy renderer can never
 * execute anything: it can only ask, and the policy gate decides.
 */
export interface ActionSpec {
  id: string
  title: string
  description: string
  risk: RiskLevel
  /** Human-readable list of what the action would change. */
  preview: string[]
  undoable: boolean
  requiresAdmin: boolean
}

export interface ApprovalToken {
  /** Must equal the action id the user approved. */
  id: string
  risk: RiskLevel
  issuedAt: number
  /** High-risk actions require the user to type the action id. */
  confirmText?: string
}

export type Decision = 'allow' | 'needs-approval' | 'deny'

export interface PolicyDecision {
  decision: Decision
  reason: string
}

export interface AuditRecord {
  ts: string
  actionId: string
  risk: RiskLevel | 'unknown'
  decision: Decision | 'error'
  approvedBy: 'none' | 'policy' | 'user'
  outcome: 'skipped' | 'executed' | 'failed'
  verified: boolean
  detail: string
}
