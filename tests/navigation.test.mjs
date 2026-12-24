import test from 'node:test'
import assert from 'node:assert/strict'
import { headingSlug } from '../src/utils/headingSlug.ts'
import { episodeQueue } from '../src/utils/episodeQueue.ts'

test('heading keys use Latin characters and stable separators', () => {
  assert.equal(headingSlug('Миф о пещере'), 'mif-o-peshchere')
  assert.equal(headingSlug('«Съёмка» — ИТМО 2026'), 'syomka-itmo-2026')
  assert.equal(headingSlug('…'), 'heading')
})

test('queue is chronological within one series and ignores unavailable recordings', () => {
  const item = (id, seriesId = 1) => ({ id, seriesId, date: '2025-01-0' + id, source: String(id) })
  const list = [item(5), item(4, 2), item(3), {...item(2), source: ''}, item(1)]
  for (const order of [list, [...list].reverse()]) {
    assert.deepEqual(episodeQueue(item(1), order, Date.parse('2025-01-04')).map(x => x.id), [1, 3])
  }
})
