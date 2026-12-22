import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readMp3HeaderDuration } from '../src/utils/mp3Header.ts'

function mpeg1({ id3Size = 0, tag = 'Xing', flags = 1, frames = 10000, nextFrame = true } = {}) {
  const offset = id3Size ? 10 + id3Size : 0
  const buffer = new ArrayBuffer(offset + 512)
  const frame = new DataView(buffer)
  if (id3Size) {
    frame.setUint32(0, 0x49443303)
    frame.setUint8(9, id3Size)
  }
  frame.setUint32(offset, 0xfffb9000) // MPEG-1, layer III, 128 kbps, 44.1 kHz.
  if (nextFrame) frame.setUint32(offset + 417, 0xfffb9000)
  frame.setUint32(offset + 36, tag === 'Info' ? 0x496e666f : tag === 'Xing' ? 0x58696e67 : 0)
  frame.setUint32(offset + 40, flags)
  frame.setUint32(offset + 44, frames)
  return buffer
}

test('reads an explicit frame count from Xing or Info, with or without ID3', () => {
  const expected = 10000 * 1152 / 44100
  assert.equal(readMp3HeaderDuration(mpeg1()), expected)
  assert.equal(readMp3HeaderDuration(mpeg1({ tag: 'Info', id3Size: 93 })), expected)
})

test('does not guess duration when the frame count is absent or invalid', () => {
  for (const opts of [{ tag: '' }, { flags: 0 }, { frames: 0 }, { nextFrame: false }]) {
    assert.equal(readMp3HeaderDuration(mpeg1(opts)), undefined)
  }
})

test('refuses truncated files and malformed or out-of-range ID3 sizes', () => {
  assert.equal(readMp3HeaderDuration(new ArrayBuffer(4)), undefined)
  assert.equal(readMp3HeaderDuration(mpeg1().slice(0, 40)), undefined)
  const invalid = mpeg1({ id3Size: 20 })
  new DataView(invalid).setUint8(6, 0x80)
  assert.equal(readMp3HeaderDuration(invalid), undefined)
  new DataView(invalid).setUint8(6, 0x7f)
  assert.equal(readMp3HeaderDuration(invalid), undefined)
})
