import { describe, expect, test } from 'bun:test'
import { observe, THRESHOLDS } from '../src/main/telemetry/observe'
import type { Snapshot } from '../src/shared/telemetry'

const GB = 1024 ** 3

function snapshot(overrides: Partial<Snapshot> = {}): Snapshot {
  return {
    at: 1_700_000_000_000,
    cpuPercent: 12,
    memory: { totalBytes: 16 * GB, freeBytes: 9 * GB },
    volumes: [{ id: 'C:', freeBytes: 200 * GB, totalBytes: 400 * GB }],
    processes: [{ name: 'example', memoryBytes: 300 * 1024 * 1024 }],
    system: null,
    battery: null,
    sampleMs: 120,
    notes: [],
    ...overrides
  }
}

function ids(snapshotValue: Snapshot, ctx = { cpuStreak: 0, startupCount: null }): string[] {
  return observe(snapshotValue, ctx).map((finding) => finding.id)
}

describe('observe', () => {
  test('healthy readings produce a single all-clear finding', () => {
    const findings = observe(snapshot(), { cpuStreak: 0, startupCount: 3 })
    expect(findings).toHaveLength(1)
    expect(findings[0].severity).toBe('ok')
    expect(findings[0].id).toBe('all-clear')
  })

  test('a single busy CPU reading is only informational', () => {
    const findings = observe(snapshot({ cpuPercent: 95 }), { cpuStreak: 1, startupCount: null })
    expect(ids(snapshot({ cpuPercent: 95 }), { cpuStreak: 1, startupCount: null })).toContain('cpu-spike')
    expect(findings.every((finding) => finding.severity !== 'warn')).toBe(true)
  })

  test('sustained CPU load at the sample threshold warns', () => {
    const result = observe(snapshot({ cpuPercent: THRESHOLDS.cpuHighPercent }), {
      cpuStreak: THRESHOLDS.cpuHighSamples,
      startupCount: null
    })
    const sustained = result.find((finding) => finding.id === 'cpu-sustained')
    expect(sustained?.severity).toBe('warn')
    expect(sustained?.evidence.join(' ')).toContain(`${THRESHOLDS.cpuHighSamples} consecutive`)
  })

  test('unreadable CPU is reported as unavailable, never as zero', () => {
    const result = observe(snapshot({ cpuPercent: null }), { cpuStreak: 0, startupCount: null })
    expect(result.some((finding) => finding.id === 'cpu-spike' || finding.id === 'cpu-sustained')).toBe(false)
    const clear = result.find((finding) => finding.id === 'all-clear')
    expect(clear?.evidence.some((line) => line.includes('unavailable'))).toBe(true)
  })

  test('low memory warns and critical memory escalates', () => {
    expect(ids(snapshot({ memory: { totalBytes: 16 * GB, freeBytes: 1.2 * GB } }))).toContain('memory-low')
    const critical = observe(snapshot({ memory: { totalBytes: 16 * GB, freeBytes: 0.5 * GB } }), {
      cpuStreak: 0,
      startupCount: null
    })
    expect(critical.find((finding) => finding.id === 'memory-critical')?.severity).toBe('critical')
  })

  test('drive space thresholds apply per volume', () => {
    const warn = ids(
      snapshot({
        volumes: [{ id: 'L:', freeBytes: 8 * GB, totalBytes: 100 * GB }]
      })
    )
    expect(warn).toContain('volume-low-L:')

    const critical = ids(
      snapshot({
        volumes: [{ id: 'L:', freeBytes: 2 * GB, totalBytes: 100 * GB }]
      })
    )
    expect(critical).toContain('volume-critical-L:')
  })

  test('battery wear and low charge are separate findings', () => {
    const worn = snapshot({
      battery: { present: true, percent: 55, onAc: true, healthPercent: 72, cycleCount: 400 }
    })
    expect(ids(worn)).toContain('battery-health')

    const low = snapshot({
      battery: { present: true, percent: 15, onAc: false, healthPercent: 95, cycleCount: 40 }
    })
    expect(ids(low)).toContain('battery-low')
  })

  test('missing readings are surfaced as a note instead of being hidden', () => {
    const result = observe(snapshot({ cpuPercent: null, memory: null, notes: ['live readings: timed out'] }), {
      cpuStreak: 0,
      startupCount: null
    })
    const unavailable = result.find((finding) => finding.id === 'data-unavailable')
    expect(unavailable?.evidence).toEqual(['live readings: timed out'])
  })

  test('a long startup list is informational', () => {
    const result = observe(snapshot(), { cpuStreak: 0, startupCount: THRESHOLDS.startupWarnCount + 4 })
    expect(result.find((finding) => finding.id === 'startup-many')?.severity).toBe('info')
  })
})
