/** Formatting helpers used by both the observation rules and the UI. */

const GB = 1024 ** 3
const MB = 1024 ** 2

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes)) return 'unavailable'
  if (bytes >= GB) return `${round(bytes / GB, 1)} GB`
  if (bytes >= MB) return `${round(bytes / MB, 0)} MB`
  return `${Math.round(bytes)} B`
}

export function percent(part: number, whole: number): number {
  if (!Number.isFinite(part) || !Number.isFinite(whole) || whole <= 0) return 0
  return round((part / whole) * 100, 1)
}

export function round(value: number, digits = 0): number {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

export function formatTime(ts: number): string {
  const d = new Date(ts)
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}
