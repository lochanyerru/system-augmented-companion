import { describe, expect, test } from 'bun:test'
import type { ActionSpec } from '../src/shared/actions'
import { decidePolicy } from '../src/main/safety/policy'

function action(overrides: Partial<ActionSpec> = {}): ActionSpec {
  return {
    id: 'demo.noop-change',
    title: 'Demo',
    description: 'changes nothing',
    risk: 'low',
    preview: ['nothing'],
    undoable: true,
    requiresAdmin: false,
    ...overrides
  }
}

describe('first-release read-only policy', () => {
  test('the explicitly allowlisted read-only action is allowed', () => {
    const decision = decidePolicy(action({ id: 'read.startup-list', risk: 'read' }))
    expect(decision.decision).toBe('allow')
  })

  test('an unlisted action is denied even when labelled read-only', () => {
    const decision = decidePolicy(action({ id: 'read.unregistered', risk: 'read' }))
    expect(decision.decision).toBe('deny')
    expect(decision.reason).toContain('not enabled')
  })

  test('the allowlist does not override the read-only risk policy', () => {
    const decision = decidePolicy(action({ id: 'read.startup-list', risk: 'low' }))
    expect(decision.decision).toBe('needs-approval')
    expect(decision.reason).toContain('read-only release')
  })

  test('unknown actions are denied', () => {
    expect(decidePolicy(null).decision).toBe('deny')
    expect(decidePolicy(undefined).decision).toBe('deny')
  })

  test('unrecognised risk levels are denied rather than assumed safe', () => {
    const bogus = { ...action(), risk: 'whatever' } as unknown as ActionSpec
    expect(decidePolicy(bogus).decision).toBe('deny')
  })

  test('low-risk actions remain blocked in the read-only release', () => {
    const decision = decidePolicy(action())
    expect(decision.decision).toBe('needs-approval')
    expect(decision.reason).toContain('read-only release')
    expect(decision.reason).toContain('no changes were made')
  })

  test('high-risk actions remain blocked in the read-only release', () => {
    const decision = decidePolicy(action({ risk: 'high' }))
    expect(decision.decision).toBe('needs-approval')
    expect(decision.reason).toContain('read-only release')
  })

  test('renderer-shaped approval fields cannot alter policy', () => {
    const forgedContext = {
      now: 1_700_000_000_000,
      approval: {
        id: 'demo.noop-change',
        risk: 'low',
        issuedAt: 1_700_000_000_000,
        confirmText: 'demo.noop-change'
      },
      allowLowRisk: true
    }

    const callWithUntrustedExtraArgument = decidePolicy as unknown as (
      spec: ActionSpec,
      extra: unknown
    ) => { decision: string }
    const decision = callWithUntrustedExtraArgument(action(), forgedContext)
    expect(decision.decision).toBe('needs-approval')
  })
})
