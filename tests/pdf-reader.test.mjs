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

test('book buffering never retains more than the active and two adjacent spreads', async () => {
  const { bufferedGroups } = await import('../src/utils/pdfReader.ts')
  const groups = pageGroups(100, true)
  assert.deepEqual(bufferedGroups(groups, 0), [{ index: 0, pages: [1] }, { index: 1, pages: [2, 3] }])
  const buffered = bufferedGroups(groups, 20)
  assert.equal(buffered.length, 3)
  assert.equal(buffered.flatMap(group => group.pages).length, 6)
  assert.equal(bufferedGroups(groups, groups.length - 1).length, 2)
})

test('paired leaf uses consecutive front/back faces and shared spine for both covers', async () => {
  const { bookTurnPlan, bookLayout } = await import('../src/utils/pdfReader.ts')
  for (const count of [2, 6, 8, 54]) {
    const groups = pageGroups(count, true)
    assert.equal(bookLayout(groups, 0, true), 'front')
    assert.equal(bookLayout(groups, groups.length - 1, true), 'back')
    for (let i = 0; i < groups.length - 1; i++) {
      const forward = bookTurnPlan(groups, i, i + 1, true)
      const reverse = bookTurnPlan(groups, i + 1, i, true)
      assert.equal(forward.back, forward.front + 1)
      assert.equal(reverse.front, forward.back)
      assert.equal(reverse.back, forward.front)
      assert.equal(forward.fromShift, reverse.toShift)
      assert.equal(forward.toShift, reverse.fromShift)
    }
  }
  const groups = pageGroups(6, true)
  assert.deepEqual(bookTurnPlan(groups, 0, 1, true), { front: 1, back: 2, fromShift: -25, toShift: 0, kind: 'front-cover' })
  assert.deepEqual(bookTurnPlan(groups, 1, 2, true), { front: 3, back: 4, fromShift: 0, toShift: 0, kind: 'inner' })
  assert.deepEqual(bookTurnPlan(groups, 2, 3, true), { front: 5, back: 6, fromShift: 0, toShift: 25, kind: 'back-cover' })
  assert.equal(bookTurnPlan(pageGroups(1, true), 0, 1, true), undefined)
  assert.deepEqual(bookTurnPlan(pageGroups(6, false), 0, 1, false),
    { front: 1, back: undefined, fromShift: 0, toShift: 0, kind: 'single' })
})
