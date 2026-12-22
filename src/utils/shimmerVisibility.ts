const candidates = [
  '.editorial-shimmer', '.editorial-skeleton__cover', '.editorial-skeleton__line', '.editorial-skeleton__action',
  '.editorial-cover__surface:has(> .decoded-image--loading)', '.reader-figure__media:has(> .decoded-image--loading)',
].join(',')
const visible = 'data-shimmer-visible'
const marker = 'data-shimmer-track'
const active = 'data-shimmer-active'

/** One shared viewport observer; no animation runs before visibility is known. */
export function installShimmerVisibility(root: HTMLElement) {
  const tracked = new Set<Element>()
  const viewport = typeof IntersectionObserver === 'undefined' ? undefined : new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (tracked.has(entry.target)) entry.target.toggleAttribute(visible, entry.isIntersecting)
    }
  })
  function sync(element: Element) {
    if (root.contains(element) && element.matches(candidates)) {
      if (tracked.has(element)) return
      tracked.add(element)
      element.setAttribute(marker, '')
      viewport?.observe(element)
    } else if (tracked.delete(element)) {
      viewport?.unobserve(element)
      element.removeAttribute(visible)
      element.removeAttribute(marker)
    }
  }

  function discover(node: Node) {
    if (!(node instanceof Element)) return
    sync(node)
    node.querySelectorAll(candidates).forEach(sync)
  }

  const mutations = new MutationObserver(records => {
    let removed = false
    for (const record of records) {
      if (!(record.target instanceof Element)) continue
      sync(record.target)
      if (record.type === 'attributes') {
        // The cover can depend on the class of its direct image.
        if (record.target.parentElement) sync(record.target.parentElement)
      } else {
        for (const node of record.addedNodes) discover(node)
        removed ||= record.removedNodes.length > 0
      }
    }
    if (removed) for (const element of tracked) {
      if (!root.contains(element)) sync(element)
    }
  })

  function syncTab() { root.toggleAttribute(active, !document.hidden) }
  syncTab()
  discover(root)
  mutations.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })
  document.addEventListener('visibilitychange', syncTab)
  return () => {
    mutations.disconnect()
    viewport?.disconnect()
    document.removeEventListener('visibilitychange', syncTab)
    root.removeAttribute(active)
    for (const element of tracked) {
      element.removeAttribute(visible)
      element.removeAttribute(marker)
    }
    tracked.clear()
  }
}
