import { cancelWheelInertia } from './wheelScroll'

const reducedMotion = '(prefers-reduced-motion: reduce)'
const maxWait = 6000

export function jumpToPageTarget(target: HTMLElement) {
  cancelWheelInertia()
  target.focus({ preventScroll: true })
  target.scrollIntoView({
    behavior: window.matchMedia(reducedMotion).matches ? 'instant' : 'smooth',
    block: 'start',
    inline: 'nearest',
  })
}

function anchorElement(hash: string): HTMLElement | undefined {
  const name = hash.slice(1)
  if (!name) return
  const literal = document.getElementById(name)
  if (literal) return literal
  // Vue Router normally decodes the hash already. Try decoding only after an
  // exact match, so an id containing a literal percent sequence still works.
  try { return document.getElementById(decodeURIComponent(name)) ?? undefined } catch { return }
}

/** Await delayed route content without taking control away from the reader. */
function waitForLayout<T>(read: () => T | undefined, controller: AbortController): Promise<T | undefined> {
  const signal = controller.signal
  if (signal.aborted) return Promise.resolve(undefined)
  const ready = read()
  if (ready !== undefined) return Promise.resolve(ready)

  return new Promise(resolve => {
    const listeners = new AbortController()
    const container = document.querySelector('main') ?? document.body
    const mutations = new MutationObserver(check)
    const resize = new ResizeObserver(check)
    let finished = false
    const timeout = window.setTimeout(() => finish(), maxWait)
    function finish(value?: T) {
      if (finished) return
      finished = true
      mutations.disconnect()
      resize.disconnect()
      window.clearTimeout(timeout)
      listeners.abort()
      resolve(value)
    }
    function check() {
      const current = read()
      if (current !== undefined) finish(current)
    }
    const readerMoved = () => controller.abort()
    signal.addEventListener('abort', () => finish(), { once: true, signal: listeners.signal })
    for (const event of ['pointerdown', 'touchstart', 'wheel', 'keydown']) {
      window.addEventListener(event, readerMoved, { capture: true, passive: true, signal: listeners.signal })
    }
    mutations.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ['id', 'hidden'] })
    resize.observe(container)
    if (container !== document.body) resize.observe(document.body)
    check()
  })
}

export function waitForPageAnchor(hash: string, controller: AbortController) {
  return waitForLayout(() => {
    const target = anchorElement(hash)
    return target?.getClientRects().length ? target : undefined
  }, controller)
}

export function waitForRestorableScroll(top: number, controller: AbortController) {
  return waitForLayout(() => {
    const scrollHeight = document.scrollingElement?.scrollHeight ?? document.documentElement.scrollHeight
    return scrollHeight - window.innerHeight + 1 >= top ? true : undefined
  }, controller)
}
