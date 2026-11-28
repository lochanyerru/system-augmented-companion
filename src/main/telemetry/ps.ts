import { execFile } from 'node:child_process'
import { firstLine, parsePowerShellJson, type ParseResult } from './parse'

/**
 * The only way this app talks to PowerShell.
 *
 * The script is passed as a single argv entry to execFile (no shell), so values
 * are never re-interpreted by cmd.exe or a shell string. Callers are trusted
 * code only: the planner never reaches this function.
 */

export const PS_TIMEOUT_MS = 4000

export interface PsOptions {
  timeoutMs?: number
}

export async function runPowerShell<T = unknown>(
  script: string,
  options: PsOptions = {}
): Promise<ParseResult<T>> {
  const timeoutMs = options.timeoutMs ?? PS_TIMEOUT_MS

  return await new Promise<ParseResult<T>>((resolve) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
      { timeout: timeoutMs, windowsHide: true, maxBuffer: 8 * 1024 * 1024 },
      (error, stdout, stderr) => {
        if (error) {
          const detail = firstLine(String(stderr ?? '')) || firstLine(error.message)
          resolve({
            ok: false,
            reason: error.killed ? `PowerShell timed out after ${timeoutMs}ms` : detail || 'PowerShell failed'
          })
          return
        }
        // Non-fatal warnings on stderr are ignored when stdout still parses.
        resolve(parsePowerShellJson<T>(String(stdout ?? '')))
      }
    )
  })
}
