import type { AuditRecord } from '../../shared/actions'
import type { CommandResult, StartupListResult } from '../../shared/ipc'
import type { Finding, Snapshot } from '../../shared/telemetry'
import { formatBytes, formatTime, percent, round } from '../../shared/format'

/**
 * The v1 command bar. Deterministic on purpose: it answers only from readings
 * that were actually collected, and every answer cites the numbers behind it.
 *
 * This is also the `Planner` seam: a model would return the same shape
 * (intent + answer + evidence) or, later, a list of ActionSpec ids for the
 * policy gate. It never gets direct access to the shell.
 */

export interface IntentContext {
  snapshot: Snapshot | null
  findings: Finding[]
  startup: StartupListResult | null
  audit: AuditRecord[]
}

const HELP_LINES = [
  'This version answers from live readings only; there is no model attached yet.',
  'Try: status · cpu · memory · disk · battery · top · startup · why slow · safety · history · plan'
]

function noReading(): CommandResult {
  return {
    intent: 'collecting',
    answer: 'No reading has completed yet. The first sample takes about a second; try again shortly.',
    evidence: []
  }
}

function cpuEvidence(snapshot: Snapshot): string[] {
  return [
    `CPU now: ${snapshot.cpuPercent === null ? 'unavailable' : `${round(snapshot.cpuPercent, 0)}%`}`,
    `sampled at ${formatTime(snapshot.at)} in ${snapshot.sampleMs}ms`
  ]
}

function topByMemory(snapshot: Snapshot, count = 3): string[] {
  return snapshot.processes
    .slice(0, count)
    .map((proc) => `${proc.name}: ${formatBytes(proc.memoryBytes)}`)
}

function answerStatus(ctx: IntentContext): CommandResult {
  const snapshot = ctx.snapshot
  if (!snapshot) return noReading()

  const memory = snapshot.memory
    ? `${formatBytes(snapshot.memory.freeBytes)} free of ${formatBytes(snapshot.memory.totalBytes)}`
    : 'memory unavailable'
  const disks = snapshot.volumes
    .map((volume) => `${volume.id} ${formatBytes(volume.freeBytes)} free (${percent(volume.freeBytes, volume.totalBytes)}%)`)
    .join(' · ')
  const battery = snapshot.battery
    ? `${snapshot.battery.percent === null ? 'charge unavailable' : `${snapshot.battery.percent}%`}${
        snapshot.battery.onAc === null ? '' : snapshot.battery.onAc ? ', on AC' : ', on battery'
      }`
    : 'no battery reported'

  const problems = ctx.findings.filter((f) => f.severity === 'warn' || f.severity === 'critical')
  const verdict =
    problems.length === 0
      ? 'Nothing is outside the thresholds this version checks.'
      : `${problems.length} thing${problems.length === 1 ? '' : 's'} worth a look: ${problems.map((p) => p.title).join('; ')}.`

  return {
    intent: 'status',
    answer: verdict,
    evidence: [
      `CPU ${snapshot.cpuPercent === null ? 'unavailable' : `${round(snapshot.cpuPercent, 0)}%`}`,
      memory,
      disks ? `drives: ${disks}` : 'drives: unavailable',
      `battery: ${battery}`,
      ctx.startup?.ok ? `startup entries: ${ctx.startup.items.length}` : 'startup entries: unavailable'
    ]
  }
}

function answerWhySlow(ctx: IntentContext): CommandResult {
  const snapshot = ctx.snapshot
  if (!snapshot) return noReading()

  const problems = ctx.findings.filter((f) => f.severity === 'warn' || f.severity === 'critical')
  if (problems.length === 0) {
    return {
      intent: 'why-slow',
      answer:
        'Nothing in the current readings explains slowness. If it feels slow anyway, the cause may be something this version does not measure yet: disk queue length, GPU load, thermal throttling or a specific app.',
      evidence: [...cpuEvidence(snapshot), ...topByMemory(snapshot)]
    }
  }

  return {
    intent: 'why-slow',
    answer: problems.map((p) => `${p.title}: ${p.detail}`).join(' '),
    evidence: problems.flatMap((p) => p.evidence)
  }
}

export function runIntent(input: string, ctx: IntentContext): CommandResult {
  const text = input.trim().toLowerCase()
  if (!text) {
    return { intent: 'empty', answer: 'Type a question, or "help" for what this version can answer.', evidence: [] }
  }

  const snapshot = ctx.snapshot

  if (/^(help|\?|commands)/.test(text)) {
    return { intent: 'help', answer: HELP_LINES.join(' '), evidence: [] }
  }

  if (/(why|slow|lag|sluggish)/.test(text)) return answerWhySlow(ctx)

  if (/(status|how is|health|overview|summary)/.test(text)) return answerStatus(ctx)

  if (/(cpu|processor)/.test(text)) {
    if (!snapshot) return noReading()
    const streak = snapshot.cpuPercent !== null && snapshot.cpuPercent >= 80 ? ' (above 80%)' : ''
    return {
      intent: 'cpu',
      answer: `CPU load is ${snapshot.cpuPercent === null ? 'unavailable' : `${round(snapshot.cpuPercent, 0)}%`}${streak}.`,
      evidence: cpuEvidence(snapshot)
    }
  }

  if (/(memory|ram)/.test(text)) {
    if (!snapshot) return noReading()
    if (!snapshot.memory) {
      return { intent: 'memory', answer: 'Memory totals were not reported by Windows in the last reading.', evidence: snapshot.notes }
    }
    const { freeBytes, totalBytes } = snapshot.memory
    return {
      intent: 'memory',
      answer: `${formatBytes(freeBytes)} of ${formatBytes(totalBytes)} is free (${percent(freeBytes, totalBytes)}%).`,
      evidence: [`free ${formatBytes(freeBytes)}`, `total ${formatBytes(totalBytes)}`, `top by memory: ${topByMemory(snapshot, 2).join(' · ') || 'unavailable'}`]
    }
  }

  if (/(disk|drive|storage|space)/.test(text)) {
    if (!snapshot) return noReading()
    if (snapshot.volumes.length === 0) {
      return { intent: 'disk', answer: 'No fixed drives were reported in the last reading.', evidence: snapshot.notes }
    }
    return {
      intent: 'disk',
      answer: snapshot.volumes
        .map((v) => `${v.id} has ${formatBytes(v.freeBytes)} free of ${formatBytes(v.totalBytes)} (${percent(v.freeBytes, v.totalBytes)}%)`)
        .join('; '),
      evidence: snapshot.volumes.map((v) => `${v.id}: free ${formatBytes(v.freeBytes)}, size ${formatBytes(v.totalBytes)}`)
    }
  }

  if (/(battery|charge|power)/.test(text)) {
    if (!snapshot) return noReading()
    if (!snapshot.battery) {
      return { intent: 'battery', answer: 'No battery was reported by this machine.', evidence: [] }
    }
    const battery = snapshot.battery
    const health =
      battery.healthPercent === null
        ? 'battery health: unavailable (the Windows battery report did not include capacity figures)'
        : `battery health: ${battery.healthPercent}% of design capacity`
    return {
      intent: 'battery',
      answer: `${battery.percent === null ? 'Charge level unavailable' : `${battery.percent}% charged`}${
        battery.onAc === null ? '' : battery.onAc ? ', plugged in' : ', running on battery'
      }.`,
      evidence: [health, battery.cycleCount === null ? 'cycle count: unavailable' : `cycle count: ${battery.cycleCount}`]
    }
  }

  if (/(top|heaviest|process|app.*memory)/.test(text)) {
    if (!snapshot) return noReading()
    return {
      intent: 'top',
      answer: snapshot.processes.length === 0 ? 'No process memory figures were reported.' : 'Largest by memory right now:',
      evidence: snapshot.processes.map((p) => `${p.name}: ${formatBytes(p.memoryBytes)}`)
    }
  }

  if (/startup|boot/.test(text)) {
    if (!ctx.startup || !ctx.startup.ok) {
      return {
        intent: 'startup',
        answer: 'Startup entries could not be read in the last pass.',
        evidence: ctx.startup?.reason ? [ctx.startup.reason] : []
      }
    }
    const names = ctx.startup.items.slice(0, 6).map((item) => `${item.name} (${item.location || 'location unknown'})`)
    return {
      intent: 'startup',
      answer: `${ctx.startup.items.length} programs are registered to start with Windows. This version only reports them; toggling is not implemented.`,
      evidence: names
    }
  }

  if (/(safety|permission|approve|audit|secure)/.test(text)) {
    return {
      intent: 'safety',
      answer:
        'Read-only checks run automatically. Anything that changes your system needs your explicit approval, and high-impact actions need you to type the action id. Every attempt, including refusals, is written to the local audit log.',
      evidence: ctx.audit.length > 0 ? [`${ctx.audit.length} recent audit records loaded`] : ['audit log is empty so far']
    }
  }

  if (/history|audit|log/.test(text)) {
    if (ctx.audit.length === 0) {
      return { intent: 'history', answer: 'No actions have been attempted yet.', evidence: [] }
    }
    return {
      intent: 'history',
      answer: `Last ${Math.min(5, ctx.audit.length)} action attempts, newest first:`,
      evidence: ctx.audit
        .slice(0, 5)
        .map((record) => `${record.actionId} · ${record.decision} · ${record.outcome} · ${record.detail}`)
    }
  }

  if (/(plan|roadmap|next|milestone|todo)/.test(text)) {
    return {
      intent: 'plan',
      answer:
        'Built: system awareness, summon shortcut, permission gate and audit log. Next: application profiles and file organisation with preview and undo (gated on which actions you allow), then log interpretation and guided fixes, then memory of past fixes.',
      evidence: ['M1 system awareness: done', 'M2 desktop shell: done', 'M2b safety layer: done', 'M3 automation: not started']
    }
  }

  return {
    intent: 'unknown',
    answer: `I only answer from local readings in this version, so I cannot help with that yet. ${HELP_LINES[1]}`,
    evidence: snapshot ? cpuEvidence(snapshot) : []
  }
}
