import { runPowerShell } from '../telemetry/ps'
import { toNumber } from '../telemetry/parse'

/**
 * Battery wear. Win32_Battery's DesignCapacity/FullChargeCapacity are commonly
 * null on modern laptops, so the numbers come from the report Windows itself
 * generates (powercfg /batteryreport /xml). Missing values stay missing: the UI
 * says "unavailable" rather than inventing a health percentage.
 */

export interface BatteryHealthResult {
  ok: boolean
  reason?: string
  healthPercent: number | null
  cycleCount: number | null
  designCapacity: number | null
  fullChargeCapacity: number | null
}

export const BATTERY_SCRIPT = [
  "$ErrorActionPreference='Stop'",
  "$tmp=Join-Path $env:TEMP ('assistant-battery-'+[guid]::NewGuid().ToString()+'.xml')",
  'powercfg /batteryreport /xml /output $tmp | Out-Null',
  'if (-not (Test-Path -LiteralPath $tmp)) { throw "battery report was not created" }',
  '[xml]$x=Get-Content -LiteralPath $tmp -Raw',
  '$b=$x.BatteryReport.Batteries.Battery | Select-Object -First 1',
  '$d=$null; $f=$null; $c=$null',
  'if ($null -ne $b) {',
  'if ($b.DesignCapacity) { $d=[double]$b.DesignCapacity }',
  'if ($b.FullChargeCapacity) { $f=[double]$b.FullChargeCapacity }',
  'if ($b.CycleCount) { $c=[double]$b.CycleCount }',
  '}',
  'Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue',
  '[pscustomobject]@{ design=$d; full=$f; cycles=$c } | ConvertTo-Json -Compress'
].join('; ')

interface RawBattery {
  design?: unknown
  full?: unknown
  cycles?: unknown
}

let cache: { at: number; result: BatteryHealthResult } | null = null

export async function refreshBatteryHealth(): Promise<BatteryHealthResult> {
  const parsed = await runPowerShell<RawBattery>(BATTERY_SCRIPT, { timeoutMs: 15000 })

  let result: BatteryHealthResult
  if (!parsed.ok) {
    result = {
      ok: false,
      reason: parsed.reason,
      healthPercent: null,
      cycleCount: null,
      designCapacity: null,
      fullChargeCapacity: null
    }
  } else {
    const design = toNumber(parsed.data.design)
    const full = toNumber(parsed.data.full)
    const cycles = toNumber(parsed.data.cycles)
    const healthPercent =
      design !== null && full !== null && design > 0 ? Math.round((full / design) * 1000) / 10 : null
    result = {
      ok: healthPercent !== null,
      reason: healthPercent === null ? 'battery report did not include capacity figures' : undefined,
      healthPercent,
      cycleCount: cycles,
      designCapacity: design,
      fullChargeCapacity: full
    }
  }

  cache = { at: Date.now(), result }
  return result
}

/** Cached read for the live sampler: refreshing spawns powercfg and is slow. */
export function cachedBatteryHealth(maxAgeMs = 10 * 60 * 1000): BatteryHealthResult | null {
  if (!cache) return null
  if (Date.now() - cache.at > maxAgeMs) return null
  return cache.result
}
