import type { ObjectDirective } from 'vue'

const listeners = new WeakMap<HTMLElement, AbortController>()
const pointerQuery = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

export const vCoverTilt: ObjectDirective<HTMLElement> = {
  mounted(frame) {
    const controller = new AbortController()
    const { signal } = controller
    listeners.set(frame, controller)
    frame.setAttribute('data-cover-tilt', '')
    const canTilt = window.matchMedia(pointerQuery)

    const reset = () => {
      frame.removeAttribute('data-cover-tilt-active')
      frame.style.removeProperty('--cover-pitch')
      frame.style.removeProperty('--cover-yaw')
    }

    frame.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || !canTilt.matches) return
      const { left, top, width, height } = frame.getBoundingClientRect()
      if (!width || !height) return
      const x = (event.clientX - left) / width
      const y = (event.clientY - top) / height
      if (x < 0 || x > 1 || y < 0 || y > 1) return reset()
      frame.style.setProperty('--cover-pitch', String(.5 - y))
      frame.style.setProperty('--cover-yaw', String(x - .5))
      frame.setAttribute('data-cover-tilt-active', '')
    }, { signal, passive: true })
    frame.addEventListener('pointerleave', reset, { signal, passive: true })
    frame.addEventListener('pointercancel', reset, { signal, passive: true })
    canTilt.addEventListener('change', reset, { signal })
  },
  beforeUnmount(frame) {
    listeners.get(frame)?.abort()
    listeners.delete(frame)
  },
}
