import type { Finding, Snapshot, SystemInfo } from '../../shared/telemetry'
import type { StartupListResult } from '../../shared/ipc'
import { observe, THRESHOLDS } from './observe'
import type { LiveRead, SystemRead } from './sources'

/**
 * Polling loop. Cadence is chosen by the caller (fast while the window is
 * visible, stopped when it is hidden) so the assistant does not become the load
 * it is meant to explain. Each pass reports its own duration in `sampleMs`.
 */

export interface SampleEvent {
  snapshot: Snapshot
  findings: Finding[]
  cpuHistory: number[]
  startupCount: number | null
}

export interface SamplerDeps {
  cadenceMs: () => number
  onSample: (event: SampleEvent) => void
  log: (message: string) => void
  readSystem: () => Promise<SystemRead>
  readLive: () => Promise<LiveRead>
  readStartup: () => Promise<StartupListResult>
  batteryHealth: () => { healthPercent: number | null; cycleCount: number | null } | null
}

const HISTORY_LIMIT = 40
const SLOW_REFRESH_EVERY = 20

export class Sampler {
  private timer: NodeJS.Timeout | null = null
  private ticks = 0
  private inFlight = false
  private cpuStreak = 0
  private cpuHistory: number[] = []
  private systemInfo: SystemInfo | null = null
  private systemNote: string | null = null
  private startup: StartupListResult | null = null
  private last: SampleEvent | null = null

  constructor(private readonly deps: SamplerDeps) {}

  start(): void {
    if (this.timer) return
    const cadence = this.deps.cadenceMs()
    void this.tick()
    this.timer = setInterval(() => void this.tick(), cadence)
    this.deps.log(`[sampler] started, cadence ${cadence}ms`)
  }

  stop(): void {
    if (!this.timer) return
    clearInterval(this.timer)
    this.timer = null
    this.deps.log('[sampler] stopped (window hidden)')
  }

  get running(): boolean {
    return this.timer !== null
  }

  getLast(): SampleEvent | null {
    return this.last
  }

  getStartup(): StartupListResult | null {
    return this.startup
  }

  async tick(): Promise<void> {
    if (this.inFlight) return
    this.inFlight = true
    const started = Date.now()

    try {
      const refreshSlow = this.ticks % SLOW_REFRESH_EVERY === 0
      if (!this.systemInfo || refreshSlow) {
        const system = await this.deps.readSystem()
        this.systemInfo = system.info
        this.systemNote = system.reason ?? null
      }
      if (!this.startup || refreshSlow) {
        this.startup = await this.deps.readStartup()
      }

      const live = await this.deps.readLive()
      const health = this.deps.batteryHealth()
      const battery = live.battery
        ? { ...live.battery, healthPercent: health?.healthPercent ?? null, cycleCount: health?.cycleCount ?? null }
        : null

      const notes = [...live.notes]
      if (this.systemNote) notes.push(this.systemNote)
      if (this.startup && !this.startup.ok && this.startup.reason) {
        notes.push(`startup items: ${this.startup.reason}`)
      }

      const cpu = live.cpuPercent
      if (cpu !== null) {
        this.cpuStreak = cpu >= THRESHOLDS.cpuHighPercent ? this.cpuStreak + 1 : 0
        this.cpuHistory.push(cpu)
        if (this.cpuHistory.length > HISTORY_LIMIT) this.cpuHistory.shift()
      }

      const snapshot: Snapshot = {
        at: Date.now(),
        cpuPercent: cpu,
        memory: live.memory,
        volumes: live.volumes,
        processes: live.processes,
        system: this.systemInfo,
        battery,
        sampleMs: Date.now() - started,
        notes
      }

      const startupCount = this.startup?.ok ? this.startup.items.length : null
      const findings = observe(snapshot, { cpuStreak: this.cpuStreak, startupCount })

      this.last = { snapshot, findings, cpuHistory: [...this.cpuHistory], startupCount }
      this.deps.onSample(this.last)

      if (this.ticks % 10 === 0) {
        this.deps.log(`[sampler] pass ${this.ticks} took ${snapshot.sampleMs}ms`)
      }
    } catch (error) {
      this.deps.log(`[sampler] pass failed: ${error instanceof Error ? error.message : String(error)}`)
    } finally {
      this.ticks += 1
      this.inFlight = false
    }
  }
}
