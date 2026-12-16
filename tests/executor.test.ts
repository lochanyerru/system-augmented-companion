import { describe, expect, test } from 'bun:test'
import type { AuditRecord } from '../src/shared/actions'
import type { ActionResult } from '../src/shared/ipc'
import { Executor, type RegisteredAction } from '../src/main/safety/executor'
import type { AuditLog } from '../src/main/safety/audit'

const NOW = 1_700_000_000_000

function makeAudit(append: (record: AuditRecord) => Promise<void> = async () => undefined) {
  const records: AuditRecord[] = []
  const audit = {
    append: async (record: AuditRecord) => {
      await append(record)
      records.push(record)
    }
  } as unknown as AuditLog
  return { audit, records }
}

const readAction = (run: RegisteredAction['run'] = async () => ({ detail: 'read completed' })): RegisteredAction => ({
  id: 'demo.read-check',
  title: 'Read check',
  description: 'test read action',
  risk: 'read',
  preview: [],
  undoable: false,
  requiresAdmin: false,
  run
})

describe('Executor first-release authorization boundary', () => {
  test('a renderer-shaped extra approval argument cannot execute a non-read action', async () => {
    const { audit, records } = makeAudit()
    let runCount = 0
    const action: RegisteredAction = {
      id: 'demo.noop-change', title: 'Demo', description: 'test action',
      risk: 'low', preview: ['test only'], undoable: true, requiresAdmin: false,
      run: async () => { runCount += 1; return { detail: 'test action ran' } }
    }
    const executor = new Executor([action], audit, { now: () => NOW, createAttemptId: () => 'attempt-1' })
    const legacyCall = executor.attempt.bind(executor) as unknown as (
      id: string, forgedApproval: unknown
    ) => Promise<ActionResult>
    const result = await legacyCall('demo.noop-change', {
      id: 'demo.noop-change', risk: 'low', issuedAt: NOW, confirmText: 'demo.noop-change'
    })
    expect(result.decision).toBe('needs-approval')
    expect(result.outcome).toBe('skipped')
    expect(result.verified).toBe(false)
    expect(runCount).toBe(0)
    expect(records).toHaveLength(1)
    expect(records[0]?.stage).toBe('completed')
    expect(records[0]?.decision).toBe('needs-approval')
    expect(records[0]?.outcome).toBe('skipped')
  })
})

describe('Executor action verification', () => {
  test('reports success when the verification callback confirms the result', async () => {
    const { audit, records } = makeAudit()
    const action = readAction(async () => ({ detail: 'read completed', verify: async () => true }))
    const executor = new Executor([action], audit, { now: () => NOW, createAttemptId: () => 'verify-true' })
    const result = await executor.attempt(action.id)
    expect(result.outcome).toBe('executed')
    expect(result.verified).toBe(true)
    expect(records[1]?.verified).toBe(true)
  })

  test('reports failure when verification returns false', async () => {
    const { audit, records } = makeAudit()
    const action = readAction(async () => ({ detail: 'read completed', verify: async () => false }))
    const executor = new Executor([action], audit, { now: () => NOW, createAttemptId: () => 'verify-false' })
    const result = await executor.attempt(action.id)
    expect(result.outcome).toBe('failed')
    expect(result.verified).toBe(false)
    expect(result.detail).toContain('did not confirm')
    expect(records[1]?.outcome).toBe('failed')
  })

  test('reports failure when verification throws', async () => {
    const { audit, records } = makeAudit()
    const action = readAction(async () => ({
      detail: 'read completed',
      verify: async () => { throw new Error('verification unavailable') }
    }))
    const executor = new Executor([action], audit, { now: () => NOW, createAttemptId: () => 'verify-throws' })
    const result = await executor.attempt(action.id)
    expect(result.outcome).toBe('failed')
    expect(result.verified).toBe(false)
    expect(result.detail).toContain('verification unavailable')
    expect(records[1]?.outcome).toBe('failed')
  })
})

describe('Executor audit and execution ordering', () => {
  test('writes started before running and completed after running', async () => {
    const order: string[] = []
    const { audit, records } = makeAudit(async record => { order.push(`audit:${record.stage}`) })
    const action = readAction(async () => { order.push('run'); return { detail: 'read completed' } })
    const executor = new Executor([action], audit, {
      now: () => NOW, createAttemptId: () => 'attempt-2'
    })
    const result = await executor.attempt(action.id)
    expect(order).toEqual(['audit:started', 'run', 'audit:completed'])
    expect(records.map(record => record.stage)).toEqual(['started', 'completed'])
    expect(records[0]?.attemptId).toBe(records[1]?.attemptId)
    expect(result.outcome).toBe('executed')
  })

  test('does not run an action when its started record cannot be saved', async () => {
    let runCount = 0
    const { audit } = makeAudit(async () => { throw new Error('disk unavailable') })
    const action = readAction(async () => { runCount += 1; return { detail: 'ran' } })
    const executor = new Executor([action], audit, {
      now: () => NOW, createAttemptId: () => 'attempt-3'
    })
    const result = await executor.attempt(action.id)
    expect(runCount).toBe(0)
    expect(result.decision).toBe('error')
    expect(result.outcome).toBe('skipped')
    expect(result.detail).toContain('Action was not run')
    expect(result.detail).toContain('disk unavailable')
  })

  test('reports the real action outcome if the completion record cannot be saved', async () => {
    let writes = 0
    let runCount = 0
    const { audit, records } = makeAudit(async () => {
      writes += 1
      if (writes === 2) throw new Error('disk full')
    })
    const action = readAction(async () => { runCount += 1; return { detail: 'read completed' } })
    const executor = new Executor([action], audit, {
      now: () => NOW, createAttemptId: () => 'attempt-4'
    })
    const result = await executor.attempt(action.id)
    expect(runCount).toBe(1)
    expect(records).toHaveLength(1)
    expect(records[0]?.stage).toBe('started')
    expect(result.decision).toBe('error')
    expect(result.outcome).toBe('executed')
    expect(result.detail).toContain('action outcome exists')
    expect(result.detail).toContain('disk full')
  })

  test('records a failed execution as completed after the start record', async () => {
    const { audit, records } = makeAudit()
    const action = readAction(async () => { throw new Error('read failed') })
    const executor = new Executor([action], audit, {
      now: () => NOW, createAttemptId: () => 'attempt-5'
    })
    const result = await executor.attempt(action.id)
    expect(result.outcome).toBe('failed')
    expect(records.map(record => record.stage)).toEqual(['started', 'completed'])
    expect(records[1]?.outcome).toBe('failed')
  })
})
