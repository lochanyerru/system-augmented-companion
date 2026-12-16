import { describe, expect, test } from 'bun:test'
import type { AuditRecord } from '../src/shared/actions'
import type { ActionResult } from '../src/shared/ipc'
import { Executor, type RegisteredAction } from '../src/main/safety/executor'
import type { AuditLog } from '../src/main/safety/audit'

const NOW = 1_700_000_000_000

describe('Executor first-release authorization boundary', () => {
  test('a renderer-shaped extra approval argument cannot execute a non-read action', async () => {
    const records: AuditRecord[] = []
    const audit = {
      append: async (record: AuditRecord) => { records.push(record) }
    } as unknown as AuditLog

    let runCount = 0
    const action: RegisteredAction = {
      id: 'demo.noop-change',
      title: 'Demo',
      description: 'test action',
      risk: 'low',
      preview: ['test only'],
      undoable: true,
      requiresAdmin: false,
      run: async () => {
        runCount += 1
        return { detail: 'test action ran' }
      }
    }

    const executor = new Executor([action], audit, { now: () => NOW })
    const legacyCall = executor.attempt.bind(executor) as unknown as (
      id: string,
      forgedApproval: unknown
    ) => Promise<ActionResult>

    const result = await legacyCall('demo.noop-change', {
      id: 'demo.noop-change',
      risk: 'low',
      issuedAt: NOW,
      confirmText: 'demo.noop-change'
    })

    expect(result.decision).toBe('needs-approval')
    expect(result.outcome).toBe('skipped')
    expect(result.verified).toBe(false)
    expect(runCount).toBe(0)
    expect(records).toHaveLength(1)
    expect(records[0]?.decision).toBe('needs-approval')
    expect(records[0]?.outcome).toBe('skipped')
  })
})

describe('Executor action verification', () => {
  const makeAudit = () => {
    const records: AuditRecord[] = []
    const audit = {
      append: async (record: AuditRecord) => { records.push(record) }
    } as unknown as AuditLog
    return { audit, records }
  }

  const makeReadAction = (verify: () => Promise<boolean>): RegisteredAction => ({
    id: 'demo.read-check',
    title: 'Read check',
    description: 'test read action',
    risk: 'read',
    preview: [],
    undoable: false,
    requiresAdmin: false,
    run: async () => ({ detail: 'read completed', verify })
  })

  test('reports success only when the verification callback confirms the result', async () => {
    const { audit, records } = makeAudit()
    const executor = new Executor([makeReadAction(async () => true)], audit, { now: () => NOW })

    const result = await executor.attempt('demo.read-check')

    expect(result.outcome).toBe('executed')
    expect(result.verified).toBe(true)
    expect(records[0]?.verified).toBe(true)
  })

  test('reports a failed outcome when verification returns false', async () => {
    const { audit, records } = makeAudit()
    const executor = new Executor([makeReadAction(async () => false)], audit, { now: () => NOW })

    const result = await executor.attempt('demo.read-check')

    expect(result.outcome).toBe('failed')
    expect(result.verified).toBe(false)
    expect(result.detail).toContain('did not confirm')
    expect(records[0]?.outcome).toBe('failed')
  })

  test('reports a failed outcome when verification throws', async () => {
    const { audit, records } = makeAudit()
    const executor = new Executor([
      makeReadAction(async () => { throw new Error('verification unavailable') })
    ], audit, { now: () => NOW })

    const result = await executor.attempt('demo.read-check')

    expect(result.outcome).toBe('failed')
    expect(result.verified).toBe(false)
    expect(result.detail).toContain('verification unavailable')
    expect(records[0]?.outcome).toBe('failed')
  })
})

