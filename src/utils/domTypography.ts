import { typographText, typographyEdits } from './textTypography'

const protectedSelector = [
  'pre', 'code', 'kbd', 'samp', 'script', 'style', 'noscript', 'template', 'svg', 'math',
  '[contenteditable]:not([contenteditable="false"])', '[data-no-typography]',
  '.material-symbols-rounded', '.app-icon',
].join(',')
const protectedTextSelector = protectedSelector + ',input,textarea,option:not([value])'
const inline = new Set([
  'a', 'abbr', 'b', 'cite', 'data', 'del', 'em', 'i', 'ins', 'mark', 'q', 's', 'small',
  'span', 'strong', 'sub', 'sup', 'time', 'u', 'var',
])
const humanAttributes = ['alt', 'aria-label', 'placeholder', 'title'] as const
const attributeSelector = humanAttributes.map(attribute => `[${attribute}]`).join(',')

function formatRuns(runs: readonly Text[]) {
  if (!runs.length) return
  const spans: { node: Text; start: number; end: number }[] = []
  let source = ''
  for (const node of runs) {
    const start = source.length
    source += node.data
    spans.push({ node, start, end: source.length })
  }
  let index = spans.length - 1
  for (const edit of typographyEdits(source)) {
    while (index >= 0 && spans[index]!.start >= edit.end) index--
    for (let cursor = index; cursor >= 0 && spans[cursor]!.end > edit.start; cursor--) {
      const { node, start, end } = spans[cursor]!
      const from = Math.max(start, edit.start)
      const to = Math.min(end, edit.end)
      if (from < to) node.replaceData(from - start, to - from, from === edit.start ? edit.text : '')
    }
  }
}

/** Format one block's prose, including adjacent inline tags, without touching markup. */
export function typographInlineContent(root: Element) {
  if (root.closest(protectedTextSelector)) return
  const runs: Text[] = []
  function flush() {
    formatRuns(runs)
    runs.length = 0
  }
  function visit(node: Node) {
    if (node instanceof Text) {
      runs.push(node)
    } else if (node instanceof Element && inline.has(node.localName) && !node.matches(protectedTextSelector)) {
      for (const child of node.childNodes) visit(child)
    } else if (node instanceof Element) {
      flush()
    }
  }
  for (const child of root.childNodes) visit(child)
  flush()
}

function formatAttributes(element: Element) {
  if (element.closest(protectedSelector)) return
  for (const attribute of humanAttributes) {
    const current = element.getAttribute(attribute)
    if (!current) continue
    const next = typographText(current)
    if (next !== current) element.setAttribute(attribute, next)
  }
}

/**
 * Static UI and later Vue/API updates go through the same formatter.
 * Only text node data and human-readable attributes are changed; URLs, inputs,
 * listeners, identifiers and DOM structure are left intact.
 */
export function installEditorialTypography(root: Element): () => void {
  const flows = new Set<Element>()
  const attributes = new Set<Element>()

  function collectText(node: Node) {
    let element = node.parentElement
    if (!element || element.closest(protectedTextSelector)) return
    while (element !== root && inline.has(element.localName) && element.parentElement) {
      element = element.parentElement
    }
    if (root.contains(element)) flows.add(element)
  }

  function collectSubtree(node: Node) {
    if (node instanceof Text) return collectText(node)
    if (!(node instanceof Element) || node.closest(protectedSelector)) return
    if (node.matches(attributeSelector)) attributes.add(node)
    for (const child of node.querySelectorAll(attributeSelector)) attributes.add(child)
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) collectText(walker.currentNode)
  }

  function flush() {
    for (const element of flows) if (root.contains(element)) typographInlineContent(element)
    for (const element of attributes) if (root.contains(element)) formatAttributes(element)
    flows.clear()
    attributes.clear()
  }

  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') collectText(record.target)
      if (record.type === 'attributes' && record.target instanceof Element) attributes.add(record.target)
      if (record.type === 'childList') {
        for (const node of record.addedNodes) collectSubtree(node)
        if (record.target instanceof Element && record.removedNodes.length) {
          // Removing an inline boundary can create a newly adjacent pair of words.
          for (const node of record.target.childNodes) if (node instanceof Text) collectText(node)
        }
      }
    }
    flush()
  })
  collectSubtree(root)
  flush()
  observer.observe(root, {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: [...humanAttributes],
  })
  return () => observer.disconnect()
}
