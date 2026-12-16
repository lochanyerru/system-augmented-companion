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
