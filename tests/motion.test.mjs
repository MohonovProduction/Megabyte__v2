import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { milliseconds, animateHeight } from '../src/utils/motion.ts'

const tokens = readFileSync(new URL('../src/assets/styles/tokens.css', import.meta.url), 'utf8')

test('Web Animations reads the same durations as CSS', () => {
  assert.equal(milliseconds(' 0.32s '), 320)
  assert.equal(milliseconds(' 180ms '), 180)
  assert.equal(milliseconds('0ms'), 0)
})

test('motion durations increase with scale and are disabled for reduced motion', () => {
  const [normal, reduced] = tokens.split('@media (prefers-reduced-motion: reduce)')
  let previous = 0
  for (const name of ['feedback', 'list', 'panel', 'flip']) {
    const pattern = new RegExp('--motion-' + name + ':\\s*([^;]+);')
    const duration = milliseconds(normal.match(pattern)[1])
    assert.ok(duration > previous)
    assert.equal(milliseconds(reduced.match(pattern)[1]), 0)
    previous = duration
  }
})

test('reduced motion skips layout measurements and animations', () => {
  const original = globalThis.matchMedia
  try {
    globalThis.matchMedia = query => ({ matches: query === '(prefers-reduced-motion: reduce)' })
    animateHeight({ isConnected: true, animate: assert.fail, getBoundingClientRect: assert.fail }, 200, '--motion-panel')
  } finally {
    if (original) globalThis.matchMedia = original
    else delete globalThis.matchMedia
  }
})
