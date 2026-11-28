import { useEffect, useMemo, useState } from 'react'
import type { TelemetryPayload } from '../shared/ipc'
import { bridge } from './lib/bridge'
import { CommandBar } from './views/CommandBar'
import { History } from './views/History'
import { Settings } from './views/Settings'
import { Status } from './views/Status'

type Tab = 'status' | 'history' | 'settings'

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'status', label: 'Status' },
  { id: 'history', label: 'History' },
  { id: 'settings', label: 'Settings' }
]

export function App() {
  const api = useMemo(() => bridge(), [])
  const [tab, setTab] = useState<Tab>('status')
  const [payload, setPayload] = useState<TelemetryPayload | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!api) return

    let cancelled = false
    void api
      .getTelemetry()
      .then((next) => {
        if (!cancelled && next) setPayload(next)
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause))
      })

    const unsubscribe = api.onTelemetry((next) => setPayload(next))
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [api])

  const shortcut = payload?.shortcut

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <h1>Windows Assistant</h1>
          <p className="muted">Local only · no account · name not finalised</p>
        </div>
        <div className="header-meta">
          {shortcut ? (
            <span className={shortcut.registered ? 'chip chip-ok' : 'chip chip-warn'}>{shortcut.accelerator}</span>
          ) : null}
          {payload ? <span className="muted">updated {new Date(payload.snapshot.at).toLocaleTimeString()}</span> : null}
        </div>
      </header>

      {!api ? (
        <div className="banner banner-warn">
          The preload bridge is unavailable, so this window cannot read system data. Open the app through Electron
          (<code>bun run dev</code>), not in a plain browser.
        </div>
      ) : null}

      {shortcut && shortcut.conflict ? <div className="banner banner-warn">{shortcut.message}</div> : null}
      {error ? <div className="banner banner-error">Telemetry error: {error}</div> : null}

      <CommandBar disabled={!api} />

      <nav className="tabs" aria-label="Sections">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            className={entry.id === tab ? 'tab tab-active' : 'tab'}
            onClick={() => setTab(entry.id)}
          >
            {entry.label}
          </button>
        ))}
        <span className="tabs-hint muted">Esc hides the window</span>
      </nav>

      <main className="main">
        {tab === 'status' ? <Status payload={payload} /> : null}
        {tab === 'history' ? <History /> : null}
        {tab === 'settings' ? <Settings /> : null}
      </main>
    </div>
  )
}
