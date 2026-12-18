import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isPublishedRelease, latestPublishedRelease } from '../src/utils/latestRelease.ts'

const now = new Date('2026-12-17T22:00:00Z') // Already Dec 18 in Petersburg.

test('uses the editorial calendar for date-only releases but respects timed publication', () => {
  assert.equal(isPublishedRelease('2026-12-18', now), true)
  assert.equal(isPublishedRelease('2026-12-19', now), false)
  assert.equal(isPublishedRelease('2026-12-18T00:00:00Z', now), false)
  assert.equal(isPublishedRelease('2026-12-18T00:00:00+03:00', now), true)
  assert.equal(isPublishedRelease('2026-02-31', now), false)
})

test('ignores future issues and invalid entries; breaks equal dates by ID without changing the array', () => {
  const paper = [
    { id: 394, title: 'Future', date: '2026-12-23' },
    { id: 390, title: 'Prior', date: '2026-11-30' },
    { id: 393, title: 'Latest', date: '2026-12-18' },
    { id: 392, title: 'Tie', date: '2026-12-18' },
    { id: 400, title: ' ', date: '2026-12-18' },
    { id: 409, title: 'Invalid', date: 'not a date' },
  ]
  assert.equal(latestPublishedRelease(paper, now)?.id, 393)
  assert.equal(paper[0].id, 394)
  assert.equal(latestPublishedRelease(paper.slice(0, 1), now), undefined)
})
