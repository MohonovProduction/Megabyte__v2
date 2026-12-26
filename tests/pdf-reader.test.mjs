import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pageGroups, groupIndex, adjacentPage } from '../src/utils/pdfReader.ts'

test('reader groups preserve the cover, pairs and trailing sheet', () => {
  assert.deepEqual(pageGroups(0, true), [])
  assert.deepEqual(pageGroups(1, true), [[1]])
  assert.deepEqual(pageGroups(2, true), [[1], [2]])
  assert.deepEqual(pageGroups(3, true), [[1], [2, 3]])
  assert.deepEqual(pageGroups(4, true), [[1], [2, 3], [4]])
  assert.deepEqual(pageGroups(5, true), [[1], [2, 3], [4, 5]])
  assert.deepEqual(pageGroups(6, false), [[1], [2], [3], [4], [5], [6]])
})

test('navigation from either side of a spread is bounded and advances one spread', () => {
  const groups = pageGroups(6, true)
  assert.equal(groupIndex(groups, 3), 1)
  assert.equal(adjacentPage(groups, 3, 1), 4)
  assert.equal(adjacentPage(groups, 3, -1), 1)
  assert.equal(adjacentPage(groups, 1, -1), 1)
  assert.equal(adjacentPage(groups, 6, 1), 6)
  assert.equal(groupIndex(pageGroups(6, false), 3), 2)
})
