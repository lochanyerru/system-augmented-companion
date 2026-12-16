import { useCallback, useEffect, useState } from 'react'
import type { AuditRecord } from '../../shared/actions'
import type { ActionResult } from '../../shared/ipc'
import { bridge } from '../lib/bridge'

export function History() {
  const api = bridge()
  const [records, setRecords] = useState<AuditRecord[]>([])
  const [attempt, setAttempt] = useState<ActionResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!api) return
    try {
      setRecords(await api.listAudit(50))
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    }
  }, [api])

  useEffect(() => {
    void refresh()
  }, [refresh])

  async function tryWithoutApproval(): Promise<void> {
    if (!api) return
    const result = await api.attemptAction('demo.noop-change')
    setAttempt(result)
    await refresh()
  }

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <h2>Action audit log</h2>
          <div className="row">
            <button type="button" className="button button-quiet" onClick={() => void refresh()}>
              Refresh
            </button>
          </div>
        </div>
        <p className="muted small">
          Attempts are recorded before execution and again when finished. A start without a completion means the outcome
          could not be recorded. The log stores action ids and outcomes only — never message text or file contents.
        </p>

        {error ? <div className="banner banner-error">Could not read the audit log: {error}</div> : null}

        {records.length === 0 ? (
          <p className="muted">No actions have been attempted yet.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Stage</th>
                <th>Action</th>
                <th>Risk</th>
                <th>Decision</th>
                <th>Outcome</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record, index) => (
                <tr key={`${record.attemptId ?? 'legacy'}-${record.stage ?? 'legacy'}-${record.ts}-${record.actionId}-${index}`}>
                  <td className="mono">{new Date(record.ts).toLocaleTimeString()}</td>
                  <td>{record.stage ?? 'legacy'}</td>
                  <td className="mono">{record.actionId}</td>
                  <td>{record.risk}</td>
                  <td>
                    <span className={`badge badge-${record.decision === 'allow' ? 'ok' : record.decision === 'deny' ? 'critical' : 'warn'}`}>
                      {record.decision}
                    </span>
                  </td>
                  <td>{record.outcome}</td>
                  <td className="muted small">{record.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="panel">
        <h2>Prove the gate works</h2>
        <p>
          The demo action changes nothing. Attempting it without approval should be refused and written to the log above.
        </p>
        <button type="button" className="button" onClick={() => void tryWithoutApproval()} disabled={!api}>
          Attempt demo action without approval
        </button>
        {attempt ? (
          <article className={attempt.decision === 'allow' ? 'answer answer-ok' : 'answer answer-warn'}>
            <p className="answer-text">
              {attempt.decision} — {attempt.reason}
            </p>
            <ul className="evidence">
              <li>outcome: {attempt.outcome}</li>
              <li>verified: {attempt.verified ? 'yes' : 'no'}</li>
              <li>{attempt.detail}</li>
            </ul>
          </article>
        ) : null}
      </section>
    </div>
  )
}
