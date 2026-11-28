import { useRef, useState } from 'react'
import type { CommandResult } from '../../shared/ipc'
import { bridge } from '../lib/bridge'

const SUGGESTIONS = ['status', 'why slow', 'disk', 'battery', 'top', 'startup', 'safety', 'plan']

interface CommandBarProps {
  disabled: boolean
}

export function CommandBar({ disabled }: CommandBarProps) {
  const api = bridge()
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [result, setResult] = useState<CommandResult | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(query: string): Promise<void> {
    if (!api || !query.trim()) return
    setBusy(true)
    try {
      const answer = await api.runCommand(query)
      setResult(answer)
    } catch (error) {
      setResult({
        intent: 'error',
        answer: error instanceof Error ? error.message : String(error),
        evidence: []
      })
    } finally {
      setBusy(false)
      inputRef.current?.focus()
    }
  }

  return (
    <section className="command">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void submit(text)
        }}
      >
        <input
          ref={inputRef}
          className="command-input"
          value={text}
          disabled={disabled || busy}
          placeholder="Ask about this computer…  (Ctrl+Alt+Space to summon)"
          onChange={(event) => setText(event.target.value)}
          aria-label="Command"
        />
        <button type="submit" className="button" disabled={disabled || busy}>
          {busy ? 'Reading…' : 'Ask'}
        </button>
      </form>

      <div className="suggestions">
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            className="pill"
            onClick={() => {
              setText(suggestion)
              void submit(suggestion)
            }}
          >
            {suggestion}
          </button>
        ))}
      </div>

      {result ? (
        <article className="answer">
          <p className="answer-text">{result.answer}</p>
          {result.evidence.length > 0 ? (
            <ul className="evidence">
              {result.evidence.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : null}
          <p className="muted small">intent: {result.intent} · answered from local readings</p>
        </article>
      ) : null}
    </section>
  )
}
