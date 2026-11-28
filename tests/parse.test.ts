import { describe, expect, test } from 'bun:test'
import { asArray, parsePowerShellJson, toBoolean, toNumber, toText } from '../src/main/telemetry/parse'

describe('parsePowerShellJson', () => {
  test('parses a plain object', () => {
    const result = parsePowerShellJson<{ a: number }>('{"a":1}')
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data.a).toBe(1)
  })

  test('parses an array', () => {
    const result = parsePowerShellJson<number[]>('[1,2,3]')
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data).toHaveLength(3)
  })

  test('strips a UTF-8 BOM', () => {
    const result = parsePowerShellJson<{ a: number }>('\uFEFF{"a":2}')
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data.a).toBe(2)
  })

  test('ignores banner noise before the JSON payload', () => {
    const noisy = 'WARNING: something\r\n{"cpuPercent":42}\r\n'
    const result = parsePowerShellJson<{ cpuPercent: number }>(noisy)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data.cpuPercent).toBe(42)
  })

  test('empty output fails with a readable reason instead of parsing to null', () => {
    const result = parsePowerShellJson('   ')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toContain('no output')
  })

  test('unparseable output fails and quotes the first line', () => {
    const result = parsePowerShellJson('Access is denied.\r\nmore')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toContain('Access is denied.')
  })
})

describe('json coercion helpers', () => {
  test('single CIM results become arrays', () => {
    expect(asArray({ a: 1 })).toEqual([{ a: 1 }])
    expect(asArray([{ a: 1 }])).toEqual([{ a: 1 }])
    expect(asArray(null)).toEqual([])
    expect(asArray(undefined)).toEqual([])
  })

  test('numbers keep null instead of becoming zero', () => {
    expect(toNumber(0)).toBe(0)
    expect(toNumber('12.5')).toBe(12.5)
    expect(toNumber('')).toBeNull()
    expect(toNumber(null)).toBeNull()
    expect(toNumber('abc')).toBeNull()
    expect(toNumber(Number.NaN)).toBeNull()
  })

  test('text and booleans are coerced defensively', () => {
    expect(toText('x')).toBe('x')
    expect(toText(5)).toBe('5')
    expect(toText(undefined)).toBe('')
    expect(toBoolean(true)).toBe(true)
    expect(toBoolean('false')).toBe(false)
    expect(toBoolean(null)).toBeNull()
  })
})
