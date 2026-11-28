/**
 * Generates assets/icon.png (64x64) with no image dependencies.
 * Run with: bun run icon
 *
 * The tray needs a real bitmap (nativeImage cannot read SVG), so the icon is
 * encoded here rather than checked in as an opaque blob: the source in this
 * file is the icon's definition and stays reviewable.
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const SIZE = 64

type Rgba = [number, number, number, number]

const BG: Rgba = [17, 24, 39, 255]
const FRAME: Rgba = [125, 211, 252, 255]
const ACCENT: Rgba = [56, 189, 248, 255]
const BAR: Rgba = [226, 232, 240, 255]

function insideRoundRect(x: number, y: number, r: number): boolean {
  const min = 2
  const max = SIZE - 3
  if (x < min || y < min || x > max || y > max) return false
  const cx = x < min + r ? min + r : x > max - r ? max - r : x
  const cy = y < min + r ? min + r : y > max - r ? max - r : y
  const dx = x - cx
  const dy = y - cy
  return dx * dx + dy * dy <= r * r
}

function pixel(x: number, y: number): Rgba {
  if (!insideRoundRect(x, y, 12)) return [0, 0, 0, 0]

  // Monitor outline.
  const inScreen = x >= 12 && x <= 51 && y >= 12 && y <= 38
  const onFrame =
    inScreen && (x <= 14 || x >= 49 || y <= 14 || y >= 36)
  if (onFrame) return FRAME

  // Three signal bars inside the screen.
  const bars: Array<[number, number, number]> = [
    [19, 30, 4],
    [27, 24, 4],
    [35, 18, 4]
  ]
  for (const [bx, top, w] of bars) {
    if (x >= bx && x < bx + w && y >= top && y <= 33) return BAR
  }

  // Stand.
  if (x >= 30 && x <= 33 && y > 38 && y <= 48) return ACCENT
  if (x >= 22 && x <= 41 && y > 48 && y <= 51) return ACCENT

  return BG
}

function crc32(buf: Buffer): number {
  let c = ~0
  for (let i = 0; i < buf.length; i++) {
    c = (c >>> 8) ^ CRC_TABLE[(c ^ buf[i]) & 0xff]
  }
  return ~c >>> 0
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

function encodePng(): Buffer {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(SIZE, 0)
  ihdr.writeUInt32BE(SIZE, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1))
  let p = 0
  for (let y = 0; y < SIZE; y++) {
    raw[p++] = 0 // filter: none
    for (let x = 0; x < SIZE; x++) {
      const [r, g, b, a] = pixel(x, y)
      raw[p++] = r
      raw[p++] = g
      raw[p++] = b
      raw[p++] = a
    }
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ])
}

const out = resolve(import.meta.dir, '..', 'assets', 'icon.png')
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, encodePng())
console.log(`wrote ${out}`)
