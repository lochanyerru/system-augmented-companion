import { appendFile, mkdir, readFile, rename, stat } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { AuditRecord } from '../../shared/actions'

/**
 * Append-only record of every action attempt: allowed, needs-approval, denied
 * or failed. JSONL, one record per line, rotated by size.
 *
 * Deliberately records no message text, file contents or file paths: the log
 * answers "what did the assistant try to do" without becoming a data store.
 */

export const DEFAULT_MAX_BYTES = 5 * 1024 * 1024
export const DEFAULT_MAX_FILES = 5

export class AuditLog {
  constructor(
    readonly filePath: string,
    private readonly maxBytes: number = DEFAULT_MAX_BYTES,
    private readonly maxFiles: number = DEFAULT_MAX_FILES
  ) {}

  async append(record: AuditRecord): Promise<void> {
    try {
      await mkdir(dirname(this.filePath), { recursive: true })
      await this.rotateIfNeeded()
      await appendFile(this.filePath, `${JSON.stringify(record)}\n`, 'utf8')
    } catch (error) {
      // Never let a logging failure take down the action path silently: report it.
      console.error(`[audit] could not write ${this.filePath}: ${String(error)}`)
    }
  }

  /** Newest first. Malformed lines are skipped rather than breaking the view. */
  async read(limit = 100): Promise<AuditRecord[]> {
    let raw: string
    try {
      raw = await readFile(this.filePath, 'utf8')
    } catch {
      return []
    }

    const records: AuditRecord[] = []
    for (const line of raw.split('\n')) {
      const trimmed = line.trim()
      if (!trimmed) continue
      try {
        records.push(JSON.parse(trimmed) as AuditRecord)
      } catch {
        continue
      }
    }
    return records.slice(-Math.max(1, limit)).reverse()
  }

  private async rotateIfNeeded(): Promise<void> {
    let size: number
    try {
      size = (await stat(this.filePath)).size
    } catch {
      return
    }
    if (size < this.maxBytes) return

    for (let index = this.maxFiles - 1; index >= 1; index--) {
      try {
        await rename(`${this.filePath}.${index}`, `${this.filePath}.${index + 1}`)
      } catch {
        continue
      }
    }
    try {
      await rename(this.filePath, `${this.filePath}.1`)
    } catch {
      // Rotation is best-effort; appending still keeps the newest records.
    }
  }
}
