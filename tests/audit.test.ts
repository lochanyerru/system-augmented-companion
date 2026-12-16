import { describe, expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { AuditLog } from '../src/main/safety/audit'
import type { AuditRecord } from '../src/shared/actions'

describe('AuditLog file persistence', () => {
  test('propagates a real file-writing failure', async () => {
    const tempDirectory = await mkdtemp(join(tmpdir(), 'sac-audit-test-'))

    try {
      // A directory at the log-file path makes appendFile fail reliably.
      const logPath = join(tempDirectory, 'audit.jsonl')
      await mkdir(logPath)

      const audit = new AuditLog(logPath)
      const record: AuditRecord = {
        attemptId: 'audit-write-failure-test',
        stage: 'completed',
        ts: new Date().toISOString(),
        actionId: 'test.audit-write-failure',
        risk: 'read',
        decision: 'allow',
        approvedBy: 'policy',
        outcome: 'executed',
        verified: true,
        detail: 'Test record; it must not be persisted.'
      }

      await expect(audit.append(record)).rejects.toThrow()
    } finally {
      await rm(tempDirectory, { recursive: true, force: true })
    }
  })
})
