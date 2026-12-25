import { typographInlineContent } from './domTypography'

const inlineTags = new Set(['a', 'abbr', 'b', 'br', 'code', 'del', 'em', 'i', 'mark', 's', 'small', 'span', 'strong', 'sub', 'sup', 'u'])
const discardedTags = new Set(['script', 'style', 'iframe', 'object', 'template', 'svg', 'math', 'noscript'])

export function webUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return

  try {
    const url = new URL(value, 'https://mbradio.ru')
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href
  } catch {
    return
  }
}

export function sanitizeInline(html: string): string {
  const input = document.createElement('template')
  input.innerHTML = html
  const output = document.createElement('div')
  function copy(node: Node, parent: HTMLElement) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = document.createTextNode(node.textContent ?? '')
      parent.append(text)
      return
    }
    if (!(node instanceof Element) || discardedTags.has(node.localName)) return

    const href = node.localName === 'a' ? webUrl(node.getAttribute('href')) : undefined
    const allowed = inlineTags.has(node.localName) && (node.localName !== 'a' || href)
    const target = allowed ? document.createElement(node.localName) : parent
    if (href && allowed) target.setAttribute('href', href)
    if (allowed) parent.append(target)
    for (const child of node.childNodes) copy(child, target)
  }

  for (const node of input.content.childNodes) copy(node, output)
  typographInlineContent(output)
  return output.innerHTML
}

const editorDate = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'long',
  timeZone: 'Europe/Moscow',
})

export function formatEditorialDate(value?: string | null): string | undefined {
  if (!value) return
  const date = new Date(value)
  if (Number.isFinite(date.getTime())) return editorDate.format(date)
}

const plurals = new Intl.PluralRules('ru')
export function episodeCount(value: number | string) {
  const count = Number(value)
  if (!Number.isFinite(count)) return String(value)
  const form = plurals.select(count)
  return `${count}\u00a0${form === 'one' ? 'выпуск' : form === 'few' ? 'выпуска' : 'выпусков'}`
}
