import test from 'node:test'
import assert from 'node:assert/strict'
import { calendarDays, rankGroups } from '../src/utils/catalog.ts'

const article = id => ({ id, publishedAt: '2026-03-0' + id + 'T09:00:00+03:00' })
const [a,b,c,d] = [1,2,3,4].map(article)

test('ranking counts each group once, includes partial matches and deduplicates coauthors', () => {
  const groups = [[a,b,b,d], [a,c], [a,c]]
  assert.deepEqual(rankGroups(groups, false), [a,c,d,b])
  assert.deepEqual(rankGroups(groups, true), [a,c,b,d])
  assert.deepEqual(rankGroups([[],[]], false), [])
})

test('calendar starts on Monday and preserves local dates across leap years', () => {
  assert.equal(calendarDays(2024,0)[0], '2024-01-01')
  assert.equal(calendarDays(2024,1)[3], '2024-02-01')
  assert.equal(calendarDays(2024,1).at(-1), '2024-02-29')
  assert.equal(calendarDays(2025,1).at(-1), '2025-02-28')
})
