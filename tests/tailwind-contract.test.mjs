import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRequire } from 'node:module'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile } from 'tailwindcss'

const root = fileURLToPath(new URL('../', import.meta.url))
const styles = join(root, 'src/assets/styles')
const require = createRequire(import.meta.url)
const read = file => readFileSync(file, 'utf8')
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)])
}
const files = walk(join(root, 'src')).filter(file => /\.(vue|ts|js)$/.test(file))
function utilities(includeShowcase) {
  const candidates = new Set()
  for (const file of files) {
    if (!includeShowcase && relative(root, file).startsWith('src/showcase/')) continue
    const source = read(file)
    assert.doesNotMatch(source, /\btw:[^\s"'\x60]*\$\{/, `Dynamic utility in ${relative(root, file)}`)
    assert.doesNotMatch(source, /\btw:[^\s"'\x60<>]*[[!]/, `Arbitrary/important utility in ${relative(root, file)}; use a named design role or scoped CSS`)
    for (const match of source.matchAll(/\btw:[a-zA-Z0-9_:/.-]+/g)) candidates.add(match[0])
  }
  return [...candidates].sort()
}
async function compileEntry(name, candidates) {
  const file = join(styles, name)
  const compiler = await compile(read(file), {
    base: styles, from: file,
    async loadStylesheet(id, base) {
      const path = id.startsWith('.') ? resolve(base, id) : require.resolve(id)
      return { path, base: dirname(path), content: read(path) }
    },
  })
  return compiler.build(candidates)
}
const selector = candidate => '.' + candidate.replace(/[^a-zA-Z0-9_-]/g, '\\$&')

test('Tailwind bridge keeps one token source and no default palette, arbitrary scale or Preflight', () => {
  const theme = read(join(styles, 'tailwind.theme.css'))
  for (const name of ['app', 'showcase']) {
    const entry = read(join(styles, `tailwind.${name}.css`))
    assert.match(entry, /tailwindcss\/theme\.css.+prefix\(tw\)/)
    assert.match(entry, /tailwindcss\/utilities\.css.+prefix\(tw\) source\(none\)/)
    assert.doesNotMatch(entry, /@import ["']tailwindcss(?:["']|\/preflight)/)
  }
  assert.doesNotMatch(read(join(styles, 'tailwind.app.css')), /@source.*showcase/)
  assert.match(read(join(styles, 'tailwind.showcase.css')), /@source.*showcase/)
  assert.match(theme, /@theme inline/)
  assert.match(theme, /--color-\*: initial/)
  assert.match(theme, /--spacing: initial/)
  assert.match(theme, /--spacing-\*: initial/)
  assert.match(theme, /--color-accent: var\(--surface-accent\)/)
  assert.match(theme, /--breakpoint-content: 768px/)
  assert.match(theme, /--breakpoint-editorial: 960px/)
  assert.match(theme, /--breakpoint-wide: 1200px/)
  assert.match(theme, /--spacing-reader-min-height: var\(--reader-min-height\)/)
  assert.match(theme, /--container-reader: var\(--reader-measure\)/)
  const spacingAliases = new Set([...theme.matchAll(/--spacing-([\w-]+):/g)].map(match => match[1]))
  for (const [, container] of theme.matchAll(/--container-([\w-]+):/g)) {
    assert.ok(!spacingAliases.has(container), `Spacing alias shadows container sizing: ${container}`)
  }
  // Every bridge declaration maps to a canonical value, except resets, zero and named media boundaries.
  for (const match of theme.matchAll(/^ {2}(--[\w*-]+): ([^;]+);/gm)) {
    const [, name, value] = match
    assert.ok(value === 'initial' || value === '0px' || /^var\(--[\w-]+\)$/.test(value) ||
      /^--breakpoint-/.test(name) && /^(768|960|1200)px$/.test(value), `Unmapped theme value: ${name} = ${value}`)
  }
})

test('all static utilities in app and showcase compile, and non-system defaults are absent', async () => {
  const rejected = ['tw:bg-red-500', 'tw:p-7', 'tw:rounded-lg', 'tw:text-xl']
  for (const [name, includeShowcase] of [['app', false], ['showcase', true]]) {
    const candidates = utilities(includeShowcase)
    assert.ok(candidates.length >= 10)
    const css = await compileEntry(`tailwind.${name}.css`, [...candidates, ...rejected])
    for (const candidate of candidates) assert.ok(css.includes(selector(candidate)), `No generated rule for ${candidate}`)
    for (const candidate of rejected) assert.ok(!css.includes(selector(candidate)), `Undocumented default emitted: ${candidate}`)
  }
})
