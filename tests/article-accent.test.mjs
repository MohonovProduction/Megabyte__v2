import test from 'node:test'
import assert from 'node:assert/strict'
import { articleAccent, luminance } from '../src/utils/articleAccent.ts'

const grey = [228, 228, 236]
test('cover accent and hover contrast on both reader backgrounds', () => {
  for (const rgb of [[255, 242, 0], [100, 245, 224], [30, 45, 80], [250, 145, 180]]) {
    const colors = articleAccent(new Uint8ClampedArray([...rgb, 255]), grey)
    for (const color of [colors.accent, colors.hover]) {
      for (const bg of [grey, [255, 255, 255]]) {
        assert.ok((luminance(bg) + 0.05) / (luminance(color) + 0.05) >= 4.5)
      }
    }
  }
})
test('neutral or transparent pixels retain the default accent', () => {
  assert.equal(articleAccent(new Uint8ClampedArray([80, 80, 80, 255, 255, 0, 0, 0]), grey), undefined)
})
test('muted blue stays visibly blue after contrast correction', () => {
  const { accent: [r, g, b] } = articleAccent(new Uint8ClampedArray([190, 200, 212, 255]), grey)
  assert.ok(b > g && g > r && (b - r) / b > 0.4)
})
