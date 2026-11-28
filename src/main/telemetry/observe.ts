import type { Finding, Snapshot } from '../../shared/telemetry'
import { formatBytes, percent, round } from '../../shared/format'

/**
 * Pure interpretation of one snapshot. No I/O, no dates, no randomness: the
 * same snapshot always yields the same findings, which is what makes the
 * "why is my laptop slow" answers auditable rather than vibes.
 */

export const THRESHOLDS = {
  cpuHighPercent: 80,
  cpuHighSamples: 3,
  freeMemoryWarnBytes: 1.5 * 1024 ** 3,
  freeMemoryCriticalBytes: 0.75 * 1024 ** 3,
  volumeWarnPercent: 10,
  volumeCriticalPercent: 5,
  batteryHealthWarnPercent: 80,
  batteryLowPercent: 20,
  startupWarnCount: 12
} as const

export interface ObserveContext {
  /** Consecutive samples at or above the CPU threshold, including this one. */
  cpuStreak: number
  startupCount: number | null
}

export function observe(snapshot: Snapshot, ctx: ObserveContext): Finding[] {
  const findings: Finding[] = []

  if (snapshot.cpuPercent !== null) {
    const cpu = snapshot.cpuPercent
    if (cpu >= THRESHOLDS.cpuHighPercent) {
      if (ctx.cpuStreak >= THRESHOLDS.cpuHighSamples) {
        findings.push({
          id: 'cpu-sustained',
          severity: 'warn',
          title: 'CPU has been busy for a while',
          detail: `Load has stayed at or above ${THRESHOLDS.cpuHighPercent}% for ${ctx.cpuStreak} readings in a row. Something is likely working continuously rather than briefly spiking.`,
          evidence: [
            `CPU ${round(cpu, 0)}% now`,
            `${ctx.cpuStreak} consecutive samples at or above ${THRESHOLDS.cpuHighPercent}%`
          ]
        })
      } else {
        findings.push({
          id: 'cpu-spike',
          severity: 'info',
          title: 'CPU is busy right now',
          detail: `A single reading at ${round(cpu, 0)}% is normal during window switches and updates. It is only reported as sustained after ${THRESHOLDS.cpuHighSamples} readings.`,
          evidence: [`CPU ${round(cpu, 0)}% now`, `streak ${ctx.cpuStreak} of ${THRESHOLDS.cpuHighSamples}`]
        })
      }
    }
  }

  if (snapshot.memory) {
    const { freeBytes, totalBytes } = snapshot.memory
    if (freeBytes < THRESHOLDS.freeMemoryCriticalBytes) {
      findings.push({
        id: 'memory-critical',
        severity: 'critical',
        title: 'Very little free memory',
        detail: 'Windows will start paging to disk, which feels like everything slowing down at once.',
        evidence: [
          `${formatBytes(freeBytes)} free of ${formatBytes(totalBytes)}`,
          `threshold: under ${formatBytes(THRESHOLDS.freeMemoryCriticalBytes)}`
        ]
      })
    } else if (freeBytes < THRESHOLDS.freeMemoryWarnBytes) {
      findings.push({
        id: 'memory-low',
        severity: 'warn',
        title: 'Memory is getting tight',
        detail: 'Free memory is below the comfort threshold. Closing a large browser window or a game launcher usually recovers it.',
        evidence: [
          `${formatBytes(freeBytes)} free of ${formatBytes(totalBytes)}`,
          `threshold: under ${formatBytes(THRESHOLDS.freeMemoryWarnBytes)}`
        ]
      })
    }
  }

  for (const volume of snapshot.volumes) {
    const freePct = percent(volume.freeBytes, volume.totalBytes)
    if (freePct < THRESHOLDS.volumeCriticalPercent) {
      findings.push({
        id: `volume-critical-${volume.id}`,
        severity: 'critical',
        title: `Drive ${volume.id} is nearly full`,
        detail: 'Windows updates and temp files need room. Storage this full can also slow down writes.',
        evidence: [`${formatBytes(volume.freeBytes)} free of ${formatBytes(volume.totalBytes)} (${freePct}%)`]
      })
    } else if (freePct < THRESHOLDS.volumeWarnPercent) {
      findings.push({
        id: `volume-low-${volume.id}`,
        severity: 'warn',
        title: `Drive ${volume.id} is filling up`,
        detail: 'Below ten percent free, Windows has less room to work with.',
        evidence: [`${formatBytes(volume.freeBytes)} free of ${formatBytes(volume.totalBytes)} (${freePct}%)`]
      })
    }
  }

  if (snapshot.battery) {
    const battery = snapshot.battery
    if (battery.healthPercent !== null && battery.healthPercent < THRESHOLDS.batteryHealthWarnPercent) {
      findings.push({
        id: 'battery-health',
        severity: 'warn',
        title: 'Battery capacity has worn down',
        detail: 'Full charge now holds less energy than when the battery was new. This is normal ageing, not a fault.',
        evidence: [`health ${battery.healthPercent}% of design capacity`, `threshold: under ${THRESHOLDS.batteryHealthWarnPercent}%`]
      })
    }
    if (battery.percent !== null && battery.percent <= THRESHOLDS.batteryLowPercent && battery.onAc === false) {
      findings.push({
        id: 'battery-low',
        severity: 'info',
        title: 'Running low on battery',
        detail: 'Plug in soon if you are in the middle of something.',
        evidence: [`${battery.percent}% remaining`, 'on battery power']
      })
    }
  }

  if (ctx.startupCount !== null && ctx.startupCount > THRESHOLDS.startupWarnCount) {
    findings.push({
      id: 'startup-many',
      severity: 'info',
      title: 'Many programs start with Windows',
      detail: 'Startup entries add to boot time and keep background memory in use. Reviewing them is usually worthwhile.',
      evidence: [`${ctx.startupCount} startup entries`, `threshold: over ${THRESHOLDS.startupWarnCount}`]
    })
  }

  if (snapshot.notes.length > 0) {
    findings.push({
      id: 'data-unavailable',
      severity: 'info',
      title: 'Some readings could not be collected',
      detail: 'These are reported as unavailable rather than guessed, so nothing here should be read as a measurement.',
      evidence: snapshot.notes
    })
  }

  const hasProblem = findings.some((f) => f.severity === 'warn' || f.severity === 'critical')
  if (!hasProblem) {
    findings.unshift({
      id: 'all-clear',
      severity: 'ok',
      title: 'Nothing looks wrong in the readings collected',
      detail: 'CPU, memory, disk space and battery are all inside the thresholds this version checks.',
      evidence: [
        `CPU ${snapshot.cpuPercent === null ? 'unavailable' : `${round(snapshot.cpuPercent, 0)}%`}`,
        `memory ${snapshot.memory ? `${formatBytes(snapshot.memory.freeBytes)} free` : 'unavailable'}`,
        `drives checked ${snapshot.volumes.length}`
      ]
    })
  }

  return findings
}
