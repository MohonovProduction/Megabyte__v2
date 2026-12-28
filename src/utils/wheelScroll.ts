import Lenis from 'lenis'
import {milliseconds} from './motion'

const motionPreference = '(prefers-reduced-motion: reduce)'
const scrollKeys = new Set(['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '])
let scroll: Lenis | undefined

export function cancelWheelInertia() {
  if (scroll?.isScrolling === 'smooth') scroll.reset()
}

/** Programmatic document navigation uses the same scroll controller as wheel input. */
export function scrollReaderTo(top: number, done: () => void) {
  cancelWheelInertia()
  const style = getComputedStyle(document.documentElement)
  const duration = milliseconds(style.getPropertyValue('--motion-panel'))
  if (!duration || matchMedia(motionPreference).matches) {
    window.scrollTo({top, behavior: 'instant'})
    done()
    return () => undefined
  }
  let ended = false
  let timer = 0
  const finish = () => {
    if (ended) return
    ended = true
    window.clearTimeout(timer)
    window.removeEventListener('scrollend', finish)
    done()
  }
  // Lenis can be interrupted by native touch gestures without firing onComplete.
  timer = window.setTimeout(finish, duration * 2 + 100)
  if (scroll) {
    const values = style.getPropertyValue('--motion-easing').match(/-?(?:\d*\.)?\d+/g)?.map(Number)
    const easing = values?.length === 4 ? (time: number) => {
      const [x1, y1, x2, y2] = values
      const bezier = (t: number, a: number, b: number) =>
        3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3
      let min = 0, max = 1
      for (let i = 0; i < 16; i++) {
        const mid = (min + max) / 2
        if (bezier(mid, x1, x2) < time) min = mid
        else max = mid
      }
      return time === 0 || time === 1 ? time : bezier((min + max) / 2, y1, y2)
    } : undefined
    scroll.scrollTo(top, {duration: duration / 1000, easing, onComplete: finish})
  } else {
    window.addEventListener('scrollend', finish, {once: true})
    window.scrollTo({top, behavior: 'smooth'})
  }
  return () => {
    if (ended) return
    ended = true
    window.clearTimeout(timer)
    window.removeEventListener('scrollend', finish)
    cancelWheelInertia()
    window.scrollTo({top: window.scrollY, behavior: 'instant'})
  }
}

/** Smooth vertical wheel/trackpad input without replacing native page layout. */
export function installWheelScroll() {
  const reducedMotion = window.matchMedia(motionPreference)
  const controller = new AbortController()
  const capture = { capture: true, passive: true, signal: controller.signal }

  function applyPreference() {
    scroll?.destroy()
    scroll = reducedMotion.matches ? undefined : new Lenis({
      autoRaf: true,
      // API content and PDF pages can change the scroll height between input events.
      naiveDimensions: true,
      lerp: 0.12,
      // Touch already has platform inertia; keep horizontal gestures and zoom native too.
      syncTouch: false,
      allowNestedScroll: true,
      prevent: node => node.matches('dialog, iframe, input, select, textarea, [contenteditable], .reader-gallery__frame, .pdf-fullscreen-scroll'),
      virtualScroll: ({ event, deltaX, deltaY }) => event.type === 'wheel'
        && !event.ctrlKey && !event.shiftKey && Math.abs(deltaY) > Math.abs(deltaX),
    })
  }

  window.addEventListener('keydown', event => {
    if (scrollKeys.has(event.key) || event.key === 'Tab') cancelWheelInertia()
  }, capture)
  window.addEventListener('pointerdown', cancelWheelInertia, capture)
  window.addEventListener('touchstart', cancelWheelInertia, capture)
  reducedMotion.addEventListener('change', applyPreference, { signal: controller.signal })
  applyPreference()

  return () => {
    controller.abort()
    scroll?.destroy()
    scroll = undefined
  }
}
