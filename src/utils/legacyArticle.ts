import { headingSlug } from './headingSlug'
import { safeLegacyUrl } from './legacyArticleUrl'

// Parse into an inert template, then build a NEW presentation tree. Never
// mount the source DOM, copy arbitrary attributes, or send its HTML to v-html.
const allowedNames = [
  'p', 'div', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a', 'abbr', 'b', 'br', 'cite',
  'code', 'del', 'em', 'i', 'ins', 'mark', 'q', 's', 'small', 'strong', 'sub', 'sup', 'u',
  'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'blockquote', 'pre', 'hr', 'figure', 'figcaption', 'img',
  'table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
] as const
const allowedTags = new Set<string>(allowedNames)
const blockedTags = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'template', 'svg', 'math', 'noscript',
  'form', 'input', 'textarea', 'button', 'select', 'option', 'base', 'link', 'meta',
  'audio', 'video', 'source', 'canvas',
])
const omittedMedia = new Set(['iframe', 'object', 'embed', 'audio', 'video', 'canvas', 'svg', 'math'])
const htmlNamespace = 'http://www.w3.org/1999/xhtml'

type Tag = typeof allowedNames[number]
export type LegacyNode = string | {
  tag: Tag
  children: LegacyNode[]
  id?: string
  alignment?: 'center' | 'right'
  href?: string
  src?: string
  alt?: string
  title?: string
  width?: number
  height?: number
  colspan?: number
  rowspan?: number
  start?: number
  scope?: 'row' | 'col' | 'rowgroup' | 'colgroup'
}

function positiveInteger(value: string | null, max: number) {
  if (!value || !/^\d+$/.test(value)) return
  const n = Number(value)
  if (Number.isSafeInteger(n) && n > 0 && n <= max) return n
}

function heading(tag: string): boolean {
  return /^h[1-6]$/.test(tag)
}

export function parseLegacyArticle(html: string, articleId: number) {
  const template = document.createElement('template')
  template.innerHTML = html
  const base = `https://mbradio.ru/publication/${encodeURIComponent(String(articleId))}`
  const sourceIds = new Map<string, string>()
  const assignedIds = new Map<Element, string>()
  const occurrences = new Map<string, number>()
  let anchorCount = 0
  let hasOmittedContent = false
  let hasContent = false

  const blocked = (el: Element) => el.namespaceURI !== htmlNamespace || blockedTags.has(el.localName)
  function register(el: Element) {
    if (blocked(el)) {
      if (omittedMedia.has(el.localName)) hasOmittedContent = true
      return
    }
    const original = [el.getAttribute('id'), el.localName === 'a' ? el.getAttribute('name') : null].filter((value): value is string => !!value)
    let id: string | undefined
    if (heading(el.localName)) {
      const slug = headingSlug(el.textContent ?? '')
      const count = (occurrences.get(slug) ?? 0) + 1
      occurrences.set(slug, count)
      id = `section-${slug}:${count}`
    } else if (original.length && allowedTags.has(el.localName)) id = `legacy-anchor-${++anchorCount}`
    if (id) {
      assignedIds.set(el, id)
      for (const value of original) if (!sourceIds.has(value)) sourceIds.set(value, id)
    }
    for (const child of el.children) register(child)
  }
  for (const child of template.content.children) register(child)

  function link(value: string | null): string | undefined {
    const href = safeLegacyUrl(value, base)
    if (!href) return
    const url = new URL(href)
    const current = new URL(base)
    if (url.origin === current.origin && url.pathname === current.pathname && url.hash) {
      let target = url.hash.slice(1)
      try { target = decodeURIComponent(target) } catch { /* keep literal fragment */ }
      const mapped = sourceIds.get(target)
      if (mapped) return '#' + mapped
    }
    return href
  }

  function copy(node: Node): LegacyNode[] {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? ''
      if (text.trim()) hasContent = true
      return [text]
    }
    if (!(node instanceof Element) || blocked(node)) return []
    const children = [...node.childNodes].flatMap(copy)
    const name = node.localName
    if (!allowedTags.has(name)) return children

    const id = assignedIds.get(node)
    // Preserve the common legacy text-alignment hint without applying its CSS.
    const align = (node.getAttribute('align') || (node instanceof HTMLElement ? node.style.textAlign : '')).toLowerCase()
    const alignment = align === 'center' || align === 'right' ? align : undefined
    // h1 is the article title, not a second primary heading from legacy markup.
    const tag = (name === 'h1' ? 'h2' : name) as Tag
    const result: Exclude<LegacyNode, string> = { tag, children, id, alignment }
    const title = node.getAttribute('title')
    if (title) result.title = title

    if (tag === 'a') {
      result.href = link(node.getAttribute('href'))
      // Preserve text and named destinations even when a link is unsafe.
      if (!result.href) result.tag = 'span'
    } else if (tag === 'img') {
      result.src = safeLegacyUrl(node.getAttribute('src'), base)
      if (!result.src) return []
      result.alt = node.getAttribute('alt') ?? ''
      result.width = positiveInteger(node.getAttribute('width'), 20000)
      result.height = positiveInteger(node.getAttribute('height'), 20000)
      hasContent = true
    } else if (tag === 'td' || tag === 'th') {
      result.colspan = positiveInteger(node.getAttribute('colspan'), 100)
      result.rowspan = positiveInteger(node.getAttribute('rowspan'), 100)
      const scope = node.getAttribute('scope')
      if (scope === 'row' || scope === 'col' || scope === 'rowgroup' || scope === 'colgroup') result.scope = scope
    } else if (tag === 'ol') {
      result.start = positiveInteger(node.getAttribute('start'), 1000000)
    }
    return [result]
  }

  const nodes = [...template.content.childNodes].flatMap(copy)
  return { nodes, hasContent, hasOmittedContent }
}
