import Lenis from 'lenis'

const motionPreference = '(prefers-reduced-motion: reduce)'
const scrollKeys = new Set(['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '])
let scroll: Lenis | undefined

export function cancelWheelInertia() {
  if (scroll?.isScrolling === 'smooth') scroll.reset()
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
      prevent: node => node.matches('dialog, iframe, input, select, textarea, [contenteditable], .reader-gallery__frame'),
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
