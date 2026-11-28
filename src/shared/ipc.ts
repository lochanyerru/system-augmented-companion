import type { BatteryReading, Finding, Snapshot } from './telemetry'
import type { ActionSpec, ApprovalToken, AuditRecord } from './actions'

export const IPC = {
  telemetryGet: 'telemetry:get',
  telemetryUpdate: 'telemetry:update',
  startupList: 'startup:list',
  batteryHealth: 'battery:health',
  commandRun: 'command:run',
  auditList: 'audit:list',
  actionsList: 'actions:list',
  actionAttempt: 'action:attempt',
  shortcutGet: 'shortcut:get',
  shortcutSet: 'shortcut:set',
  hide: 'app:hide',
  appInfo: 'app:info'
} as const

export interface ShortcutStatus {
  accelerator: string
  registered: boolean
  /** True when the OS refused the chord because another app owns it. */
  conflict: boolean
  message: string
}

export interface AppInfo {
  name: string
  version: string
  dataDir: string
  auditPath: string
  cadenceVisibleMs: number
  cadenceHiddenMs: number
  planner: 'null'
  electronVersion: string
  chromeVersion: string
  nodeVersion: string
}

export interface TelemetryPayload {
  snapshot: Snapshot
  findings: Finding[]
  cpuHistory: number[]
  shortcut: ShortcutStatus
  startupCount: number | null
}

export interface StartupItem {
  name: string
  command: string
  location: string
}

export interface StartupListResult {
  ok: boolean
  reason?: string
  items: StartupItem[]
}

export interface CommandResult {
  intent: string
  answer: string
  evidence: string[]
}

export interface ActionResult {
  actionId: string
  decision: string
  reason: string
  outcome: string
  verified: boolean
  detail: string
}

/** The entire surface the renderer is allowed to touch. Implemented in preload. */
export interface AssistantApi {
  getTelemetry(): Promise<TelemetryPayload>
  onTelemetry(cb: (payload: TelemetryPayload) => void): () => void
  listStartup(): Promise<StartupListResult>
  batteryHealth(): Promise<BatteryReading | null>
  runCommand(text: string): Promise<CommandResult>
  listAudit(limit?: number): Promise<AuditRecord[]>
  listActions(): Promise<ActionSpec[]>
  attemptAction(id: string, token?: ApprovalToken): Promise<ActionResult>
  getShortcut(): Promise<ShortcutStatus>
  setShortcut(accelerator: string): Promise<ShortcutStatus>
  hide(): Promise<void>
  appInfo(): Promise<AppInfo>
}
