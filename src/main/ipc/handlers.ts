import { ipcMain } from 'electron'
import type { ActionSpec, ApprovalToken, AuditRecord } from '../../shared/actions'
import { IPC } from '../../shared/ipc'
import type {
  ActionResult,
  AppInfo,
  CommandResult,
  ShortcutStatus,
  StartupListResult,
  TelemetryPayload
} from '../../shared/ipc'
import type { BatteryReading } from '../../shared/telemetry'

/**
 * IPC boundary. Handlers validate what arrives from the renderer and delegate;
 * they hold no policy of their own. The renderer is treated as untrusted input
 * because a renderer bug should not become a privilege escalation.
 */

export interface HandlerDeps {
  getTelemetry: () => TelemetryPayload | null
  listStartup: () => Promise<StartupListResult>
  batteryHealth: () => Promise<BatteryReading | null>
  runCommand: (text: string) => Promise<CommandResult>
  listAudit: (limit: number) => Promise<AuditRecord[]>
  listActions: () => ActionSpec[]
  attemptAction: (id: string, token?: ApprovalToken) => Promise<ActionResult>
  getShortcut: () => ShortcutStatus
  setShortcut: (accelerator: string) => ShortcutStatus
  hide: () => void
  appInfo: () => AppInfo
}

const MAX_COMMAND_LENGTH = 500
const ACCELERATOR_PATTERN = /^[A-Za-z0-9+]{1,64}$/

export function registerIpcHandlers(deps: HandlerDeps): void {
  ipcMain.handle(IPC.telemetryGet, () => deps.getTelemetry())
  ipcMain.handle(IPC.startupList, () => deps.listStartup())
  ipcMain.handle(IPC.batteryHealth, () => deps.batteryHealth())
  ipcMain.handle(IPC.auditList, (_event, limit: unknown) => {
    const safeLimit = typeof limit === 'number' && Number.isFinite(limit) ? Math.min(Math.max(Math.trunc(limit), 1), 500) : 100
    return deps.listAudit(safeLimit)
  })
  ipcMain.handle(IPC.actionsList, () => deps.listActions())
  ipcMain.handle(IPC.actionAttempt, (_event, id: unknown, token: unknown) => {
    if (typeof id !== 'string' || id.length === 0 || id.length > 100) {
      return {
        actionId: typeof id === 'string' ? id : '(invalid)',
        decision: 'deny',
        reason: 'malformed action id',
        outcome: 'skipped',
        verified: false,
        detail: 'malformed action id'
      }
    }
    return deps.attemptAction(id, sanitiseToken(token))
  })
  ipcMain.handle(IPC.commandRun, (_event, text: unknown) => {
    if (typeof text !== 'string') {
      return { intent: 'invalid', answer: 'That command could not be read.', evidence: [] }
    }
    return deps.runCommand(text.slice(0, MAX_COMMAND_LENGTH))
  })
  ipcMain.handle(IPC.shortcutGet, () => deps.getShortcut())
  ipcMain.handle(IPC.shortcutSet, (_event, accelerator: unknown) => {
    if (typeof accelerator !== 'string' || !ACCELERATOR_PATTERN.test(accelerator)) {
      return { ...deps.getShortcut(), message: 'That is not a valid shortcut. Use something like Control+Alt+Space.' }
    }
    return deps.setShortcut(accelerator)
  })
  ipcMain.handle(IPC.hide, () => deps.hide())
  ipcMain.handle(IPC.appInfo, () => deps.appInfo())
}

function sanitiseToken(value: unknown): ApprovalToken | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const raw = value as Record<string, unknown>
  const id = typeof raw.id === 'string' ? raw.id : ''
  const risk = raw.risk
  const issuedAt = typeof raw.issuedAt === 'number' ? raw.issuedAt : Number.NaN
  if (!id) return undefined
  if (risk !== 'read' && risk !== 'low' && risk !== 'high') return undefined
  if (!Number.isFinite(issuedAt)) return undefined
  const confirmText = typeof raw.confirmText === 'string' ? raw.confirmText : undefined
  return { id, risk, issuedAt, confirmText }
}
