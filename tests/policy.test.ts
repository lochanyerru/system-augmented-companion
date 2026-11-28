import { describe, expect, test } from 'bun:test'
import type { ActionSpec, ApprovalToken } from '../src/shared/actions'
import { decidePolicy, DEFAULT_TOKEN_TTL_MS } from '../src/main/safety/policy'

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

function token(overrides: Partial<ApprovalToken> = {}): ApprovalToken {
  return { id: 'demo.noop-change', risk: 'low', issuedAt: NOW - 1000, ...overrides }
}

describe('decidePolicy', () => {
  test('read-only actions are allowed without asking', () => {
    expect(decidePolicy(action({ risk: 'read' }), { now: NOW }).decision).toBe('allow')
  })

  test('an unknown action is denied', () => {
    expect(decidePolicy(null, { now: NOW }).decision).toBe('deny')
    expect(decidePolicy(undefined, { now: NOW }).decision).toBe('deny')
  })

  test('an unrecognised risk level is denied rather than assumed safe', () => {
    const bogus = { ...action(), risk: 'whatever' } as unknown as ActionSpec
    expect(decidePolicy(bogus, { now: NOW }).decision).toBe('deny')
  })

  test('low risk without approval asks for approval', () => {
    const decision = decidePolicy(action(), { now: NOW })
    expect(decision.decision).toBe('needs-approval')
    expect(decision.reason).toContain('needs your approval')
  })

  test('a matching approval allows the action', () => {
    expect(decidePolicy(action(), { now: NOW, approval: token() }).decision).toBe('allow')
  })

  test('an approval for another action is denied', () => {
    const decision = decidePolicy(action(), { now: NOW, approval: token({ id: 'other.action' }) })
    expect(decision.decision).toBe('deny')
    expect(decision.reason).toContain('different action')
  })

  test('an approval issued for a lower risk cannot cover a higher one', () => {
    const high = action({ risk: 'high' })
    const decision = decidePolicy(high, { now: NOW, approval: token({ risk: 'low' }) })
    expect(decision.decision).toBe('deny')
    expect(decision.reason).toContain('risk level')
  })

  test('expired approvals are denied', () => {
    const stale = token({ issuedAt: NOW - DEFAULT_TOKEN_TTL_MS - 1 })
    expect(decidePolicy(action(), { now: NOW, approval: stale }).decision).toBe('deny')
  })

  test('approvals from the future are denied', () => {
    const future = token({ issuedAt: NOW + 5_000 })
    expect(decidePolicy(action(), { now: NOW, approval: future }).decision).toBe('deny')
  })

  test('high risk needs the typed confirmation on top of approval', () => {
    const high = action({ risk: 'high' })
    const unconfirmed = token({ risk: 'high' })
    expect(decidePolicy(high, { now: NOW, approval: unconfirmed }).decision).toBe('deny')

    const confirmed = token({ risk: 'high', confirmText: 'demo.noop-change' })
    expect(decidePolicy(high, { now: NOW, approval: confirmed }).decision).toBe('allow')
  })

  test('a preference can allow low risk but never high risk', () => {
    expect(decidePolicy(action(), { now: NOW, allowLowRisk: true }).decision).toBe('allow')
    expect(decidePolicy(action({ risk: 'high' }), { now: NOW, allowLowRisk: true }).decision).toBe('needs-approval')
  })
})
