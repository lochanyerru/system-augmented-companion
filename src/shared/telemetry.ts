/** Plain data shared by main, preload and renderer. No node/electron imports. */

export type Severity = 'ok' | 'info' | 'warn' | 'critical'

export interface SystemInfo {
  osCaption: string
  osBuild: string
  manufacturer: string
  model: string
  cpuName: string
  cpuCores: number
  totalMemoryBytes: number
  collectedAt: number
}

export interface MemoryReading {
  totalBytes: number
  freeBytes: number
}

export interface VolumeReading {
  id: string
  freeBytes: number
  totalBytes: number
}

export interface ProcessReading {
  name: string
  memoryBytes: number
}

export interface BatteryReading {
  present: boolean
  /** Charge level 0-100, null when Windows did not report it. */
  percent: number | null
  /** True when running on AC power. */
  onAc: boolean | null
  /** Full-charge capacity as a percentage of design capacity, null when unreadable. */
  healthPercent: number | null
  cycleCount: number | null
}

/**
 * One measurement pass. Every field that could not be read is null (or empty)
 * and the reason is listed in `notes`; nothing is ever defaulted to zero.
 */
export interface Snapshot {
  at: number
  cpuPercent: number | null
  memory: MemoryReading | null
  volumes: VolumeReading[]
  processes: ProcessReading[]
  system: SystemInfo | null
  battery: BatteryReading | null
  /** Wall time the collection took, so polling cost is measurable, not assumed. */
  sampleMs: number
  notes: string[]
}

export interface Finding {
  id: string
  severity: Severity
  title: string
  detail: string
  /** The concrete numbers a finding was derived from. */
  evidence: string[]
}
