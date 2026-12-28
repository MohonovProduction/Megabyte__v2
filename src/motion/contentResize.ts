import { animate, useMotionValue } from 'motion-v'
import type { Directive, DirectiveBinding } from 'vue'
import { resizeAnticipation, resizeTransition } from './presets'
import { resolveMotionTokens } from './tokens'
import { subscribeMotionPreferences } from './preferences'

type Key = string | number | boolean | undefined
type Resize = { before: () => void; after: () => void; dispose: () => void }
const mounted = new WeakMap<HTMLElement, Resize>()

/** Layout dimensions, not transformed client rectangles (e.g. player stack/zoom). */
function width(el: HTMLElement) {
  const size = Number.parseFloat(getComputedStyle(el).inlineSize)
  return Number.isFinite(size) ? size : el.offsetWidth
}

function attach(el: HTMLElement, key: Key) {
  if (key === undefined) return
  const original = el.style.inlineSize
  const value = useMotionValue(0)
  let reduced = false
  let pending: number | undefined
  let generation = 0
  let control: ReturnType<typeof animate> | undefined
  const write = value.on('change', next => {
    el.style.inlineSize = Math.max(0, next) + 'px'
  })
  function restore() {
    generation++
    control?.stop()
    control = undefined
    pending = undefined
    el.style.inlineSize = original
    el.removeAttribute('data-content-resizing')
  }
  function spring(to: number, growing: boolean, version: number) {
    if (version !== generation) return
    const tokens = resolveMotionTokens(el)
    control = animate(value, to, {
      ...resizeTransition(tokens, reduced, growing),
      onComplete: () => { if (version === generation) restore() },
    })
  }
  const stopPreferences = subscribeMotionPreferences(next => {
    reduced = next.reduced
    if (reduced) restore()
  })
  window.addEventListener('resize', restore, { passive: true })
  mounted.set(el, {
    before() {
      if (reduced || !el.isConnected) return
      const from = width(el)
      if (!from) return
      const wasAnimating = !!control
      generation++
      control?.stop()
      control = undefined
      if (!wasAnimating || Math.abs(value.get() - from) > 1) value.jump(from)
      pending = from
      el.style.inlineSize = from + 'px'
      el.setAttribute('data-content-resizing', '')
    },
    after() {
      const from = pending
      pending = undefined
      if (from === undefined || reduced || !el.isConnected) { restore(); return }
      // Measure natural target within the same render turn, before the next paint.
      el.style.inlineSize = original
      el.removeAttribute('data-content-resizing')
      const to = width(el)
      if (!to || Math.abs(to - from) < 1) { restore(); return }
      el.style.inlineSize = from + 'px'
      el.setAttribute('data-content-resizing', '')
      const version = generation
      const tokens = resolveMotionTokens(el)
      const preparation = resizeAnticipation(tokens, from, to)
      if (preparation !== undefined) {
        control = animate(value, preparation, {
          type: 'tween', duration: tokens.resize.anticipationDuration, ease: 'easeOut',
          onComplete: () => spring(to, false, version),
        })
      } else {
        spring(to, to > from, version)
      }
    },
    dispose() {
      restore()
      write()
      stopPreferences()
      window.removeEventListener('resize', restore)
    },
  })
}

/** Opt in only on controls whose actual text/size changes. The model updates
 * normally; the directive only animates the width of the existing native node. */
export const vContentResize: Directive<HTMLElement, Key> = {
  mounted(el, binding) { attach(el, binding.value) },
  beforeUpdate(el, binding) {
    if (binding.value !== binding.oldValue) mounted.get(el)?.before()
  },
  updated(el, binding: DirectiveBinding<Key>) {
    const animation = mounted.get(el)
    if (binding.value === undefined && animation) {
      animation.dispose()
      mounted.delete(el)
    } else if (binding.value !== binding.oldValue && animation) animation.after()
    else if (!animation && binding.value !== undefined) attach(el, binding.value)
  },
  beforeUnmount(el) { mounted.get(el)?.dispose(); mounted.delete(el) },
}
