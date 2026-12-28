import { readdirSync, readFileSync } from 'node:fs'
import { resolve, relative, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { parse } from '@vue/compiler-sfc'

const root = new URL('../', import.meta.url)
const base = fileURLToPath(new URL('src/', root))
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  const path = join(dir, entry.name)
  return entry.isDirectory() ? walk(path) : [path]
})
const centralFile = name => /^assets\/styles\/tokens(?:\.[\w-]+)?\.css$/.test(name)
const color = /(?:#[\da-f]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch|lab|lch)\(|\b(?:white|black|red|yellow|blue|gray|grey)\b)/i
const length = /(?<![\w.-])-?(?:\d*\.\d+|\d+)(?:px|rem|em|ch|vw|vh|dvh|svh|vmin|vmax)\b/i
const duration = /(?<![\w.-])(?:\d*\.\d+|\d+)(?:ms|s)\b/i

export function literalCandidate(prop, value) {
  // Ignore var() names, not fallback values; new literal fallbacks also deserve review.
  const v = value.replace(/var\(\s*--[\w-]+\s*\)/g, 'VAR').replace(/var\(\s*--[\w-]+\s*,/g, 'FALLBACK(')
  if (prop.startsWith('--')) return false
  if (/^(font(?:-[\w-]+)?|line-height|letter-spacing)$/.test(prop)) {
    return length.test(v) || /\b[1-9][0-9][0-9]\b/.test(v) ||
      (prop === 'line-height' && /^\d/.test(v)) ||
      (prop === 'font-family' && !/^(?:inherit|initial|unset|VAR|system-ui)$/.test(v.trim()))
  }
  if (/color|background|shadow|^fill$|^stroke$|^border(?!.*radius)|^outline$/.test(prop)) {
    return color.test(v) || (/shadow|border|outline/.test(prop) && length.test(v))
  }
  if (/radius$/.test(prop)) return length.test(v) || /\b\d+%/.test(v)
  if (/^(?:padding|margin|gap|column-gap|row-gap|scroll-padding|scroll-margin)(?:-[\w-]+)?$/.test(prop)) return length.test(v)
  if (/^(?:(?:min-|max-)?(?:width|height|inline-size|block-size)|grid-template-columns|grid-template-rows|flex-basis|aspect-ratio)$/.test(prop)) return length.test(v)
  if (/^(?:transition|animation)(?:-[\w-]+)?$/.test(prop)) return duration.test(v) || /\bcubic-bezier\(/.test(v)
  if (prop === 'z-index') return /^-?\d+$/.test(v.trim())
  if (prop === 'opacity') return /^0?\.\d+$/.test(v.trim())
  return false
}

export function scanDesignSystem() {
  const files = walk(base).filter(path => /\.(css|vue|ts)$/.test(path)).sort()
  const cssDefinitions = new Set(), centralDefinitions = new Set(), refs = new Set(), dynamic = new Set()
  const components = [], literals = new Map(), declarations = { count: 0, withToken: 0 }
  for (const path of files) {
    const name = relative(base, path).replaceAll('\\', '/')
    const source = readFileSync(path, 'utf8')
    if (name.startsWith('components/') && name.endsWith('.vue')) components.push(name)
    if (name.startsWith('showcase/')) continue
    for (const match of source.matchAll(/['"](--[\w-]+)['"]\s*[:,)]/g)) dynamic.add(match[1])
    // The typed motion token bridge reads literal central token names via a validated reader.
    if (name === 'motion/tokens.ts') {
      for (const match of source.matchAll(/(?:seconds|bounded|parseToken)\(read,\s*['"](--[\w-]+)['"]/g)) refs.add(match[1])
    }
    // Also cover var() strings used in Vue's style bindings or TS.
    const styles = path.endsWith('.vue') ? parse(source, { filename: path }).descriptor.styles.map(x => x.content) : path.endsWith('.css') ? [source] : []
    for (const match of source.matchAll(/var\(\s*(--[\w-]+)(?=\s*[,)]|\s*\+)/g)) refs.add(match[1])
    for (const match of source.matchAll(/(?:getPropertyValue\(\s*|useGridColumns\([^,]+,\s*\(\)\s*=>\s*)['"](--[\w-]+)['"]/g)) refs.add(match[1])
    for (const style of styles) postcss.parse(style, { from: path }).walkDecls(decl => {
      if (decl.prop.startsWith('--')) {
        cssDefinitions.add(decl.prop)
        if (centralFile(name)) centralDefinitions.add(decl.prop)
        return
      }
      declarations.count++
      if (/var\(/.test(decl.value)) declarations.withToken++
      if (centralFile(name) || decl.parent?.type === 'atrule' && decl.parent.name === 'font-face') return
      if (literalCandidate(decl.prop, decl.value)) {
        const value = decl.value.replace(/\s+/g, ' ').trim()
        const key = JSON.stringify([name, decl.prop, value])
        literals.set(key, (literals.get(key) ?? 0) + 1)
      }
    })
  }
  const registry = readFileSync(resolve(base, 'showcase/componentRegistry.ts'), 'utf8')
  const rows = [...registry.matchAll(/\b(example|embedded|queued|legacy|routeTested)\('([^']+)'/g)].map(([,state,name]) => ({ state, name }))
  const componentNames = components.map(path => path.split('/').at(-1).replace('.vue', ''))
  const registryNames = new Set(rows.map(row => row.name))
  const missingRegistry = componentNames.filter(name => !registryNames.has(name))
  const orphanRegistry = [...registryNames].filter(name => !componentNames.includes(name))
  const duplicateRegistry = [...registryNames].filter(name => rows.filter(row => row.name === name).length !== 1)
  const duplicateComponentNames = componentNames.filter((name, i) => componentNames.indexOf(name) !== i)
  const unresolvedCssVariables = [...refs].filter(token => !cssDefinitions.has(token) && !dynamic.has(token)).sort()
  const unusedCentralTokens = [...centralDefinitions].filter(token => !refs.has(token)).sort()
  const literalRows = [...literals.entries()].map(([key,count]) => {
    const [file, prop, value] = JSON.parse(key)
    return { file, prop, value, count }
  })
  return { componentCount: components.length, centralTokens: centralDefinitions.size,
    centralTokenNames: [...centralDefinitions].sort(), allDeclaredTokens: cssDefinitions.size, declarations,
    missingRegistry, orphanRegistry, duplicateRegistry, duplicateComponentNames, unresolvedCssVariables, unusedCentralTokens,
    registryCounts: Object.fromEntries([...new Set(rows.map(row => row.state))].map(state => [state, rows.filter(row => row.state === state).length])),
    literalCandidates: literalRows.reduce((sum,row) => sum + row.count,0), literalRows }
}

export function compareLiterals(actual, allowed) {
  const key = row => JSON.stringify([row.file, row.prop, row.value])
  const allowances = new Map(allowed.map(row => [key(row), row]))
  const unexpected = actual.filter(row => row.count > (allowances.get(key(row))?.count ?? 0))
  const stale = allowed.filter(row => !actual.some(current => key(current) === key(row) && current.count === row.count))
  const undocumented = allowed.filter(row => !row.reason?.trim())
  return { unexpected, stale, undocumented }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = scanDesignSystem()
  const allowanceFile = new URL('docs/design-system/literal-allowlist.json', root)
  if (process.argv.includes('--candidates')) {
    console.log(JSON.stringify(report, null, 2))
  } else {
    const allowed = JSON.parse(readFileSync(allowanceFile, 'utf8'))
    const { unexpected, stale, undocumented } = compareLiterals(report.literalRows, allowed)
    const summary = { ...report }; delete summary.literalRows; delete summary.centralTokenNames
    console.log(JSON.stringify({ ...summary, unexpectedLiterals: unexpected, staleLiteralAllowances: stale, undocumentedAllowances: undocumented }, null, 2))
    if ([report.missingRegistry, report.orphanRegistry, report.duplicateRegistry, report.duplicateComponentNames,
      report.unresolvedCssVariables, unexpected, stale, undocumented].some(items => items.length)) process.exitCode = 1
  }
}
