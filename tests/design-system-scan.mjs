import { readdirSync, readFileSync } from 'node:fs'
import { resolve, relative, join } from 'node:path'
import postcss from 'postcss'
import { parse } from '@vue/compiler-sfc'

const root = new URL('../', import.meta.url)
const src = new URL('src/', root)
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  const path = join(dir, entry.name)
  return entry.isDirectory() ? walk(path) : [path]
})
const base = decodeURIComponent(src.pathname)
const files = walk(base).filter(path => /\.(css|vue|ts)$/.test(path))
const cssDefinitions = new Set()
const centralDefinitions = new Set()
const refs = new Set()
const tokens = new Set()
const components = []
const dynamic = new Set()
for (const path of files) {
  const name = relative(base, path).replaceAll('\\', '/')
  const source = readFileSync(path, 'utf8')
  if (name.startsWith('components/') && name.endsWith('.vue')) components.push(name)
  if (name.startsWith('showcase/')) continue
  for (const match of source.matchAll(/['"](--[\w-]+)['"]\s*[:,)]/g)) dynamic.add(match[1])
  const styles = path.endsWith('.vue') ? parse(source, { filename: path }).descriptor.styles.map(x => x.content) : path.endsWith('.css') ? [source] : []
  for (const style of styles) postcss.parse(style, { from: path }).walkDecls(decl => {
    if (decl.prop.startsWith('--')) {
      tokens.add(decl.prop); cssDefinitions.add(decl.prop)
      if ((/^assets\/styles\/tokens(?:\.[\w-]+)?\.css$/).test(name)) centralDefinitions.add(decl.prop)
    }
    for (const match of decl.value.matchAll(/var\(\s*(--[\w-]+)/g)) refs.add(match[1])
  })
}
const registry = readFileSync(resolve(base, 'showcase/componentRegistry.ts'), 'utf8')
const missingRegistry = components.filter(path => !new RegExp(`['"]${path.split('/').at(-1).replace('.vue', '')}['"]`).test(registry))
const undeclared = [...refs].filter(token => !cssDefinitions.has(token) && !dynamic.has(token))
const report = { componentCount: components.length, centralTokens: centralDefinitions.size, allDeclaredTokens: tokens.size, missingRegistry, unresolvedCssVariables: undeclared }
console.log(JSON.stringify(report, null, 2))
