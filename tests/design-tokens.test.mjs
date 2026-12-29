import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const root = new URL('../', import.meta.url)
const html = readFileSync(new URL('index.html', root), 'utf8')
const tokens = readFileSync(new URL('src/assets/styles/tokens.css', root), 'utf8')
const editorialStyles = readFileSync(new URL('src/assets/styles/editorial.css', root), 'utf8')

test('early page background and browser theme color match the CSS background token', () => {
  const background = tokens.match(/--color-background:\s*(#[\da-f]{3,8})/i)?.[1]?.toLowerCase()
  const themeColor = html.match(/<meta\s+name="theme-color"\s+content="(#[\da-f]{3,8})"/i)?.[1]?.toLowerCase()
  const earlyBackground = html.match(/<style>\s*html\s*\{\s*background:\s*(#[\da-f]{3,8})\s*\}\s*<\/style>/i)?.[1]?.toLowerCase()

  assert.ok(background, 'CSS background token exists')
  assert.equal(themeColor, background)
  assert.equal(earlyBackground, background)
})

test('top-level editorial section headings consume the section typography token', () => {
  assert.match(editorialStyles, /\.editorial-section__heading\s*\{\s*font:\s*var\(--type-section\);\s*\}/)
})

test('display typography preserves explicit weight across responsive definitions', () => {
  const roles = [...tokens.matchAll(/--type-display:\s*([^;]+);/g)].map(match => match[1])
  assert.ok(roles.length >= 2)
  for (const role of roles) assert.match(role, /^700\s/)
})

test('editorial controls do not suppress every keyboard focus outline', () => {
  assert.doesNotMatch(editorialStyles, /\.editorial-home\s+:focus-visible\s*\{[^}]*outline:\s*none/)
  const foundation = readFileSync(new URL('src/assets/styles/foundation.css', root), 'utf8')
  assert.match(foundation, /:focus-visible\s*\{[^}]*outline:\s*var\(--focus-width\)/)
})

test('catalog uses the common four-column content breakpoint', async () => {
  const { contentCompactQuery } = await import('../src/utils/breakpoints.ts')
  assert.equal(contentCompactQuery, '(width < 768px)')
  const filters = readFileSync(new URL('src/components/molecules/CatalogFilters.vue', root), 'utf8')
  assert.match(filters, /matchMedia\(contentCompactQuery\)/)
  assert.ok(filters.includes(`@media ${contentCompactQuery}`))
  for (const path of ['src/components/molecules/FilterPopover.vue','src/pages/ArticlesPage.vue']) {
    assert.ok(readFileSync(new URL(path, root), 'utf8').includes(`@media ${contentCompactQuery}`))
  }
  assert.match(editorialStyles, /@media \(width < 768px\)/)
  assert.doesNotMatch(editorialStyles, /max-width:\s*767(?:\.98)?px/)
})
