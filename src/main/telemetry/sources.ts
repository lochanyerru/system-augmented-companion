import type {
  BatteryReading,
  MemoryReading,
  ProcessReading,
  SystemInfo,
  VolumeReading
} from '../../shared/telemetry'
import type { StartupItem, StartupListResult } from '../../shared/ipc'
import { asArray, toBoolean, toNumber, toText } from './parse'
import { runPowerShell } from './ps'

/**
 * Query definitions and the mapping from PowerShell's loosely typed JSON to the
 * app's own types. One spawn per source: startup cost of powershell.exe is real,
 * so system details are fetched once and live readings are a single script.
 */

export const SYSTEM_SCRIPT = [
  "$ErrorActionPreference='Stop'",
  '$os=Get-CimInstance Win32_OperatingSystem',
  '$cs=Get-CimInstance Win32_ComputerSystem',
  '$cpu=Get-CimInstance Win32_Processor | Select-Object -First 1',
  '[pscustomobject]@{',
  'osCaption=$os.Caption',
  'osBuild=[string]$os.BuildNumber',
  'manufacturer=$cs.Manufacturer',
  'model=$cs.Model',
  'cpuName=$cpu.Name',
  'cpuCores=$cpu.NumberOfCores',
  'totalMemoryBytes=$cs.TotalPhysicalMemory',
  'logicalProcessors=$cpu.NumberOfLogicalProcessors',
  'lastBoot=[string]$os.LastBootUpTime',
  'biosVersion=[string]$cs.BIOSVersion',
  'systemType=[string]$cs.SystemType',
  '} | ConvertTo-Json -Compress'
].join('\n')

/** One formatted-perf CIM read, not a Get-Counter sweep: cheap enough to poll. */
export const LIVE_SCRIPT = [
  "$ErrorActionPreference='Stop'",
  "$p=Get-CimInstance Win32_PerfFormattedData_PerfOS_Processor -Filter \"Name='_Total'\"",
  '$os=Get-CimInstance Win32_OperatingSystem',
  "$disks=@(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | Select-Object DeviceID,FreeSpace,Size)",
  '$procs=@(Get-Process | Sort-Object WS -Descending | Select-Object -First 5 Name,WS)',
  '$bat=Get-CimInstance Win32_Battery | Select-Object -First 1',
  '$bp=$null; $bs=$null',
  'if ($null -ne $bat) { $bp=$bat.EstimatedChargeRemaining; $bs=$bat.BatteryStatus }',
  '[pscustomobject]@{',
  'cpuPercent=$p.PercentProcessorTime',
  'memTotalBytes=([double]$os.TotalVisibleMemorySize * 1024)',
  'memFreeBytes=([double]$os.FreePhysicalMemory * 1024)',
  'disks=$disks',
  'procs=$procs',
  'batteryPresent=($null -ne $bat)',
  'batteryPercent=$bp',
  'batteryStatus=$bs',
  '} | ConvertTo-Json -Compress -Depth 4'
].join('\n')

export const STARTUP_SCRIPT = [
  "$ErrorActionPreference='Stop'",
  '@(Get-CimInstance Win32_StartupCommand | Select-Object Name,Command,Location) | ConvertTo-Json -Compress -Depth 3'
].join('\n')

interface RawSystem {
  osCaption?: unknown
  osBuild?: unknown
  manufacturer?: unknown
  model?: unknown
  cpuName?: unknown
  cpuCores?: unknown
  totalMemoryBytes?: unknown
}

export interface SystemRead {
  info: SystemInfo | null
  reason?: string
}

export async function readSystem(): Promise<SystemRead> {
  const result = await runPowerShell<RawSystem>(SYSTEM_SCRIPT)
  if (!result.ok) return { info: null, reason: `system details: ${result.reason}` }

  const raw = result.data
  const totalMemoryBytes = toNumber(raw.totalMemoryBytes)
  const info: SystemInfo = {
    osCaption: toText(raw.osCaption) || 'Windows',
    osBuild: toText(raw.osBuild),
    manufacturer: toText(raw.manufacturer),
    model: toText(raw.model),
    cpuName: toText(raw.cpuName),
    cpuCores: toNumber(raw.cpuCores) ?? 0,
    totalMemoryBytes: totalMemoryBytes ?? 0,
    collectedAt: Date.now()
  }
  return { info }
}

interface RawDisk {
  DeviceID?: unknown
  FreeSpace?: unknown
  Size?: unknown
}

interface RawProcess {
  Name?: unknown
  WS?: unknown
}

interface RawLive {
  cpuPercent?: unknown
  memTotalBytes?: unknown
  memFreeBytes?: unknown
  disks?: RawDisk | RawDisk[]
  procs?: RawProcess | RawProcess[]
  batteryPresent?: unknown
  batteryPercent?: unknown
  batteryStatus?: unknown
}

export interface LiveRead {
  cpuPercent: number | null
  memory: MemoryReading | null
  volumes: VolumeReading[]
  processes: ProcessReading[]
  battery: BatteryReading | null
  notes: string[]
}

export async function readLive(): Promise<LiveRead> {
  const notes: string[] = []
  const result = await runPowerShell<RawLive>(LIVE_SCRIPT)

  if (!result.ok) {
    return {
      cpuPercent: null,
      memory: null,
      volumes: [],
      processes: [],
      battery: null,
      notes: [`live readings: ${result.reason}`]
    }
  }

  const raw = result.data
  const cpuPercent = toNumber(raw.cpuPercent)
  if (cpuPercent === null) notes.push('CPU load: Windows did not report a value')

  const memTotal = toNumber(raw.memTotalBytes)
  const memFree = toNumber(raw.memFreeBytes)
  const memory: MemoryReading | null =
    memTotal !== null && memFree !== null && memTotal > 0 ? { totalBytes: memTotal, freeBytes: memFree } : null
  if (!memory) notes.push('memory: Windows did not report totals')

  const volumes: VolumeReading[] = asArray(raw.disks)
    .map((disk) => {
      const totalBytes = toNumber(disk.Size) ?? 0
      const freeBytes = toNumber(disk.FreeSpace) ?? 0
      return { id: toText(disk.DeviceID) || '?', freeBytes, totalBytes }
    })
    .filter((volume) => volume.totalBytes > 0)
  if (volumes.length === 0) notes.push('disks: no fixed volumes reported')

  const processes: ProcessReading[] = asArray(raw.procs)
    .map((proc) => ({ name: toText(proc.Name) || 'unknown', memoryBytes: toNumber(proc.WS) ?? 0 }))
    .filter((proc) => proc.memoryBytes > 0)

  const present = toBoolean(raw.batteryPresent) ?? false
  const charge = toNumber(raw.batteryPercent)
  const status = toNumber(raw.batteryStatus)
  const battery: BatteryReading | null = present
    ? {
        present: true,
        percent: charge,
        onAc: status === null ? null : status === 2,
        healthPercent: null,
        cycleCount: null
      }
    : null

  return { cpuPercent, memory, volumes, processes, battery, notes }
}

export async function readStartup(): Promise<StartupListResult> {
  const result = await runPowerShell<StartupItem | StartupItem[]>(STARTUP_SCRIPT)
  if (!result.ok) return { ok: false, reason: result.reason, items: [] }

  const items = asArray(result.data).map((item) => ({
    name: toText(item.name) || '(unnamed)',
    command: toText(item.command),
    location: toText(item.location)
  }))
  return { ok: true, items }
}
