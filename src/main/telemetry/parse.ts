/** Pure parsing helpers, kept separate from process spawning so they are testable. */

export type ParseResult<T> = { ok: true; data: T } | { ok: false; reason: string }

export function firstLine(text: string): string {
  const line = text.split(/\r?\n/).map((l) => l.trim()).find((l) => l.length > 0)
  return line ?? ''
}

function tryParse<T>(text: string): ParseResult<T> {
  try {
    return { ok: true, data: JSON.parse(text) as T }
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : String(error) }
  }
}

/**
 * PowerShell output is not always clean JSON: banner text and stream noise can
 * precede it. Try the whole string first, then the outermost JSON span.
 */
export function parsePowerShellJson<T = unknown>(raw: string): ParseResult<T> {
  const cleaned = raw.replace(/^\uFEFF/, '').trim()
  if (!cleaned) return { ok: false, reason: 'PowerShell returned no output' }

  const direct = tryParse<T>(cleaned)
  if (direct.ok) return direct

  const starts = [cleaned.indexOf('{'), cleaned.indexOf('[')].filter((i) => i >= 0)
  const start = starts.length > 0 ? Math.min(...starts) : -1
  const end = Math.max(cleaned.lastIndexOf('}'), cleaned.lastIndexOf(']'))
  if (start >= 0 && end > start) {
    const sliced = tryParse<T>(cleaned.slice(start, end + 1))
    if (sliced.ok) return sliced
  }

  return { ok: false, reason: `Could not parse PowerShell output as JSON: ${firstLine(cleaned)}` }
}

/** ConvertTo-Json emits a bare object for a single item; normalise to an array. */
export function asArray<T>(value: T | T[] | null | undefined): T[] {
  if (value === null || value === undefined) return []
  return Array.isArray(value) ? value : [value]
}

export function toNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

export function toText(value: unknown): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return ''
}

export function toBoolean(value: unknown): boolean | null {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (lower === 'true') return true
    if (lower === 'false') return false
  }
  return null
}
