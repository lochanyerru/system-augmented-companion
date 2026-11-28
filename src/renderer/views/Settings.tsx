import { useCallback, useEffect, useState } from 'react'
import type { ActionSpec } from '../../shared/actions'
import type { AppInfo, ShortcutStatus } from '../../shared/ipc'
import { bridge } from '../lib/bridge'

export function Settings() {
  const api = bridge()
  const [info, setInfo] = useState<AppInfo | null>(null)
  const [actions, setActions] = useState<ActionSpec[]>([])
  const [shortcut, setShortcut] = useState<ShortcutStatus | null>(null)
  const [accelerator, setAccelerator] = useState('')
  const [battery, setBattery] = useState<string>('not checked in this session')

  const load = useCallback(async () => {
    if (!api) return
    const [nextInfo, nextActions, nextShortcut] = await Promise.all([
      api.appInfo(),
      api.listActions(),
      api.getShortcut()
    ])
    setInfo(nextInfo)
    setActions(nextActions)
    setShortcut(nextShortcut)
    setAccelerator(nextShortcut.accelerator)
  }, [api])

  useEffect(() => {
    void load()
  }, [load])

  async function applyShortcut(): Promise<void> {
    if (!api) return
    const status = await api.setShortcut(accelerator)
    setShortcut(status)
  }

  async function checkBattery(): Promise<void> {
    if (!api) return
    setBattery('reading the Windows battery report…')
    const reading = await api.batteryHealth()
    setBattery(
      reading && reading.healthPercent !== null
        ? `${reading.healthPercent}% of design capacity${reading.cycleCount === null ? '' : ` · ${reading.cycleCount} cycles`}`
        : 'unavailable — the battery report did not include capacity figures'
    )
  }

  return (
    <div className="stack">
      <section className="panel">
        <h2>Summon shortcut</h2>
        <p className="muted small">
          Windows silently refuses a chord another app already owns, so the result is checked and shown here.
        </p>
        <div className="row">
          <input className="command-input" value={accelerator} onChange={(event) => setAccelerator(event.target.value)} aria-label="Shortcut" />
          <button type="button" className="button" onClick={() => void applyShortcut()} disabled={!api}>
            Apply
          </button>
        </div>
        {shortcut ? (
          <p className={shortcut.registered ? 'ok-text' : 'warn-text'}>
            {shortcut.registered ? '✓' : '✗'} {shortcut.message}
          </p>
        ) : null}
      </section>

      <section className="panel">
        <h2>Battery health</h2>
        <p className="muted small">
          Read on demand from <code>powercfg /batteryreport</code>, because Win32_Battery usually omits capacity figures.
        </p>
        <div className="row">
          <button type="button" className="button" onClick={() => void checkBattery()} disabled={!api}>
            Check now
          </button>
          <span className="muted">{battery}</span>
        </div>
      </section>

      <section className="panel">
        <h2>Actions this build can perform</h2>
        <p className="muted small">
          Read-only actions run automatically. Anything else needs approval, and nothing outside this list can execute.
        </p>
        <ul className="findings">
          {actions.map((action) => (
            <li key={action.id} className="finding">
              <div className="finding-head">
                <span className={`badge badge-${action.risk === 'read' ? 'ok' : 'warn'}`}>{action.risk}</span>
                <strong>{action.title}</strong>
                <span className="mono muted small">{action.id}</span>
              </div>
              <p>{action.description}</p>
              <ul className="evidence">
                {action.preview.map((line) => (
                  <li key={line}>{line}</li>
                ))}
                <li>
                  undoable: {action.undoable ? 'yes' : 'no'} · admin: {action.requiresAdmin ? 'required' : 'not required'}
                </li>
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2>This install</h2>
        {info ? (
          <ul className="plain">
            <li>
              <span>Version</span>
              <span className="muted">{info.version}</span>
            </li>
            <li>
              <span>Planner</span>
              <span className="muted">{info.planner} (no model attached in this build)</span>
            </li>
            <li>
              <span>Sampling</span>
              <span className="muted">every {info.cadenceVisibleMs / 1000}s visible · paused when hidden</span>
            </li>
            <li>
              <span>Data directory</span>
              <span className="mono muted small">{info.dataDir}</span>
            </li>
            <li>
              <span>Audit log</span>
              <span className="mono muted small">{info.auditPath}</span>
            </li>
            <li>
              <span>Runtime</span>
              <span className="muted">
                Electron {info.electronVersion} · Chromium {info.chromeVersion} · Node {info.nodeVersion}
              </span>
            </li>
          </ul>
        ) : (
          <p className="muted">Bridge unavailable.</p>
        )}
      </section>
    </div>
  )
}
