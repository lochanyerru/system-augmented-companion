import type { Severity } from '../../shared/telemetry'
import type { TelemetryPayload } from '../../shared/ipc'
import { formatBytes, formatTime, percent, round } from '../../shared/format'

interface StatusProps {
  payload: TelemetryPayload | null
}

const SEVERITY_ORDER: Record<Severity, number> = { critical: 0, warn: 1, info: 2, ok: 3 }

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <div className="sparkline sparkline-empty">collecting…</div>
  const width = 180
  const height = 40
  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width
      const y = height - (Math.min(100, Math.max(0, value)) / 100) * height
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  return (
    <svg className="sparkline" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="CPU load history">
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

export function Status({ payload }: StatusProps) {
  if (!payload) {
    return (
      <div className="panel">
        <h2>Waiting for the first reading</h2>
        <p className="muted">The sampler runs one query on start-up. This usually takes about a second.</p>
      </div>
    )
  }

  const { snapshot, findings, cpuHistory } = payload
  const memory = snapshot.memory
  const sortedFindings = [...findings].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])

  return (
    <div className="stack">
      <section className="cards">
        <article className="card">
          <h3>CPU</h3>
          <p className="value">{snapshot.cpuPercent === null ? 'unavailable' : `${round(snapshot.cpuPercent, 0)}%`}</p>
          <Sparkline values={cpuHistory} />
          <p className="muted small">{snapshot.sampleMs} ms to collect this reading</p>
        </article>

        <article className="card">
          <h3>Memory</h3>
          <p className="value">{memory ? formatBytes(memory.freeBytes) : 'unavailable'}</p>
          <p className="muted small">
            free of {memory ? formatBytes(memory.totalBytes) : 'unknown'}
            {memory ? ` · ${percent(memory.freeBytes, memory.totalBytes)}% free` : ''}
          </p>
          <div className="meter">
            <div
              className="meter-fill"
              style={{ width: memory ? `${100 - percent(memory.freeBytes, memory.totalBytes)}%` : '0%' }}
            />
          </div>
        </article>

        <article className="card">
          <h3>Drives</h3>
          {snapshot.volumes.length === 0 ? (
            <p className="value">unavailable</p>
          ) : (
            <ul className="plain">
              {snapshot.volumes.map((volume) => (
                <li key={volume.id}>
                  <strong>{volume.id}</strong> {formatBytes(volume.freeBytes)} free
                  <span className="muted small"> of {formatBytes(volume.totalBytes)}</span>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="card">
          <h3>Battery</h3>
          {snapshot.battery ? (
            <>
              <p className="value">{snapshot.battery.percent === null ? 'unavailable' : `${snapshot.battery.percent}%`}</p>
              <p className="muted small">
                {snapshot.battery.onAc === null ? 'power source unknown' : snapshot.battery.onAc ? 'on AC' : 'on battery'} ·
                health {snapshot.battery.healthPercent === null ? 'unavailable' : `${snapshot.battery.healthPercent}%`}
              </p>
            </>
          ) : (
            <p className="value">none reported</p>
          )}
        </article>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>What stands out</h2>
          <span className="muted small">rules from live readings, not guesses</span>
        </div>
        <ul className="findings">
          {sortedFindings.map((finding) => (
            <li key={finding.id} className={`finding finding-${finding.severity}`}>
              <div className="finding-head">
                <span className={`badge badge-${finding.severity}`}>{finding.severity}</span>
                <strong>{finding.title}</strong>
              </div>
              <p>{finding.detail}</p>
              <ul className="evidence">
                {finding.evidence.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel split">
        <div>
          <h2>Largest by memory</h2>
          {snapshot.processes.length === 0 ? (
            <p className="muted">No process figures reported.</p>
          ) : (
            <ul className="plain">
              {snapshot.processes.map((proc) => (
                <li key={proc.name}>
                  <span>{proc.name}</span>
                  <span className="muted">{formatBytes(proc.memoryBytes)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h2>Machine</h2>
          {snapshot.system ? (
            <ul className="plain">
              <li>
                <span>{snapshot.system.model || 'unknown model'}</span>
                <span className="muted">{snapshot.system.manufacturer}</span>
              </li>
              <li>
                <span>{snapshot.system.cpuName || 'unknown CPU'}</span>
                <span className="muted">{snapshot.system.cpuCores} cores</span>
              </li>
              <li>
                <span>{snapshot.system.osCaption}</span>
                <span className="muted">build {snapshot.system.osBuild}</span>
              </li>
              <li>
                <span>Startup entries</span>
                <span className="muted">{payload.startupCount === null ? 'unavailable' : payload.startupCount}</span>
              </li>
            </ul>
          ) : (
            <p className="muted">System details could not be read.</p>
          )}
          <p className="muted small">reading taken at {formatTime(snapshot.at)}</p>
        </div>
      </section>
    </div>
  )
}
