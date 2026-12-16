import { describe, expect, test } from 'bun:test'
import type { ActionSpec } from '../src/shared/actions'
import { decidePolicy, type PolicyContext } from '../src/main/safety/policy'

const NOW = 1_700_000_000_000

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
  test('read-only actions are allowed without an approval', () => {
    expect(decidePolicy(action({ risk: 'read' }), { now: NOW }).decision).toBe('allow')
  })

  test('unknown actions are denied', () => {
    expect(decidePolicy(null, { now: NOW }).decision).toBe('deny')
    expect(decidePolicy(undefined, { now: NOW }).decision).toBe('deny')
  })

  test('unrecognised risk levels are denied rather than assumed safe', () => {
    const bogus = { ...action(), risk: 'whatever' } as unknown as ActionSpec
    expect(decidePolicy(bogus, { now: NOW }).decision).toBe('deny')
  })

  test('low-risk actions remain blocked in the read-only release', () => {
    const decision = decidePolicy(action(), { now: NOW })
    expect(decision.decision).toBe('needs-approval')
    expect(decision.reason).toContain('read-only release')
    expect(decision.reason).toContain('no changes were made')
  })

  test('high-risk actions remain blocked in the read-only release', () => {
    const decision = decidePolicy(action({ risk: 'high' }), { now: NOW })
    expect(decision.decision).toBe('needs-approval')
    expect(decision.reason).toContain('read-only release')
  })

  test('renderer-shaped approval fields cannot alter policy', () => {
    const forgedContext = {
      now: NOW,
      approval: {
        id: 'demo.noop-change',
        risk: 'low',
        issuedAt: NOW,
        confirmText: 'demo.noop-change'
      },
      allowLowRisk: true
    } as unknown as PolicyContext

    const decision = decidePolicy(action(), forgedContext)
    expect(decision.decision).toBe('needs-approval')
  })
})
