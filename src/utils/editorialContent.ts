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

const preposition = /(?<=^|[\s«„“"‘(\[—–])(в|во|к|ко|с|со|у|о|об|обо|на|по|за|из|изо|из-за|из-под|от|ото|до|без|для|при|про|под|подо|над|надо|перед|передо|через|между|после|около|вне|ради|против|среди|вдоль|кроме|сквозь|вместо|и|а|но|не)[ \t\r\n]+(?=[^\s,.;:!?])/giu

export function bindPrepositions(text: string): string {
  return text.replace(preposition, '$1\u00a0')
}

export function sanitizeInline(html: string): string {
  const input = document.createElement('template')
  input.innerHTML = html
  const output = document.createElement('div')
  // Match across inline markup without changing links or code.
  const runs: Text[] = []
  function flush() {
    const source = runs.map(node => node.data).join('')
    let end = source.length
    // Work backwards so collapsing multiple spaces keeps earlier offsets valid.
    for (const match of [...source.matchAll(preposition)].reverse()) {
      const from = match.index + match[1]!.length
      const to = match.index + match[0].length
      while (runs.length) {
        const node = runs[runs.length - 1]!
        const start = end - node.data.length
        if (start < to) {
          node.replaceData(Math.max(0, from - start), to - Math.max(start, from), start <= from ? '\u00a0' : '')
        }
        if (start <= from) {
          end = start + node.data.length
          break
        }
        runs.pop()
        end = start
      }
    }
    runs.length = 0
  }

  function copy(node: Node, parent: HTMLElement) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = document.createTextNode(node.textContent ?? '')
      parent.append(text)
      if (!parent.closest('code')) runs.push(text)
      return
    }
    if (!(node instanceof Element) || discardedTags.has(node.localName)) return

    const href = node.localName === 'a' ? webUrl(node.getAttribute('href')) : undefined
    const allowed = inlineTags.has(node.localName) && (node.localName !== 'a' || href)
    const target = allowed ? document.createElement(node.localName) : parent
    if (href && allowed) target.setAttribute('href', href)
    if (allowed) parent.append(target)
    if (node.localName === 'br' || node.localName === 'code') flush()
    for (const child of node.childNodes) copy(child, target)
  }

  for (const node of input.content.childNodes) copy(node, output)
  flush()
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
