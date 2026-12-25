import assert from 'node:assert/strict'
import { test } from 'node:test'
import { literalCandidate, compareLiterals, scanDesignSystem } from './design-system-scan.mjs'

test('new presentation literals are flagged, but geometry and token use are valid', () => {
  assert.equal(literalCandidate('background', '#badbad'), true)
  assert.equal(literalCandidate('padding', '17px'), true)
  assert.equal(literalCandidate('border', '1px solid var(--border-subtle)'), true)
  assert.equal(literalCandidate('color', 'var(--text-primary, red)'), true)
  assert.equal(literalCandidate('transition', 'opacity 210ms ease'), true)
  assert.equal(literalCandidate('padding', 'var(--space-4)'), false)
  assert.equal(literalCandidate('width', '100%'), false)
  assert.equal(literalCandidate('margin', '0'), false)
  assert.equal(literalCandidate('grid-template-columns', 'repeat(3, 1fr)'), false)
})
test('allowlist prevents new occurrences and rejects undocumented/stale entries', () => {
  const row = { file: 'a.vue', prop: 'padding', value: '17px', count: 1, reason:'Local geometry' }
  assert.equal(compareLiterals([row], [row]).unexpected.length, 0)
  assert.equal(compareLiterals([{ ...row, count: 2 }], [row]).unexpected.length, 1)
  assert.equal(compareLiterals([row], []).unexpected.length, 1)
  assert.equal(compareLiterals([], [row]).stale.length, 1)
  assert.equal(compareLiterals([row], [{ ...row, reason:'' }]).undocumented.length, 1)
})
test('all components have exactly one registry entry and referenced CSS variables are declared', () => {
  const report = scanDesignSystem()
  assert.deepEqual(report.missingRegistry, [])
  assert.deepEqual(report.orphanRegistry, [])
  assert.deepEqual(report.duplicateRegistry, [])
  assert.deepEqual(report.unresolvedCssVariables, [])
})
