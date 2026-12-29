import { animate, useMotionValue } from 'motion-v'
import type { Directive, DirectiveBinding } from 'vue'
import { resizeAnticipation, resizeTransition, springTransition } from './presets'
import { resolveMotionTokens } from './tokens'
import { subscribeMotionPreferences } from './preferences'

type Key = string | number | boolean | undefined
// A transient state uses the same natural-size measurement but a monotonic
// transition, so a short loading/cancel label cannot trigger an extra bounce.
export type ContentResizeKey = Key | { key: Exclude<Key, undefined>; transient?: boolean }
const keyOf = (value: ContentResizeKey | null): Key => value == null ? undefined : typeof value === 'object' ? value.key : value
const isTransient = (value: ContentResizeKey) => typeof value === 'object' && Boolean(value.transient)
type Resize = { before: () => void; after: (transient: boolean) => void; dispose: () => void }
const mounted = new WeakMap<HTMLElement, Resize>()

/** Layout dimensions, not transformed client rectangles (e.g. player stack/zoom). */
function width(el: HTMLElement) {
  const size = Number.parseFloat(getComputedStyle(el).inlineSize)
  return Number.isFinite(size) ? size : el.offsetWidth
}

function attach(el: HTMLElement, key: Key) {
  if (key === undefined) return
  const original = el.style.inlineSize
  let value = useMotionValue(0)
  let reduced = false
  let pending: { from: number; interrupted: boolean; velocity: number } | undefined
  let generation = 0
  let control: ReturnType<typeof animate> | undefined
  // A deferred instant update can outlive stop() (for example CSS reduced
  // motion resolves before the MediaQueryList change event). Only the
  // current resize generation may paint; stale values cannot re-lock width.
  function write(version: number, next: number) {
    if (version === generation && !reduced) el.style.inlineSize = Math.max(0, next) + 'px'
  }
  function restore() {
    generation++
    control?.stop()
    control = undefined
    pending = undefined
    el.style.inlineSize = original
    el.removeAttribute('data-content-resizing')
  }
  function spring(to: number, growing: boolean, version: number, transient = false, velocity?: number) {
    if (version !== generation) return
    const tokens = resolveMotionTokens(el)
    control = animate(value, to, {
      ...(transient ? springTransition(tokens.resize.duration, 0, reduced) : resizeTransition(tokens, reduced, growing)),
      ...(velocity === undefined ? {} : { velocity }),
      onUpdate: next => write(version, next),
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
      const velocity = wasAnimating ? value.getVelocity() : 0
      generation++
      control?.stop()
      control = undefined
      value = useMotionValue(from)
      pending = { from, interrupted: wasAnimating, velocity }
      el.style.inlineSize = from + 'px'
      el.setAttribute('data-content-resizing', '')
    },
    after(transient) {
      const measurement = pending
      pending = undefined
      if (!measurement || reduced || !el.isConnected) { restore(); return }
      const { from, interrupted, velocity } = measurement
      // Measure natural target within the same render turn, before the next paint.
      el.style.inlineSize = original
      el.removeAttribute('data-content-resizing')
      const to = width(el)
      if (!to || Math.abs(to - from) < 1) { restore(); return }
      el.style.inlineSize = from + 'px'
      el.setAttribute('data-content-resizing', '')
      const version = generation
      const tokens = resolveMotionTokens(el)
      // A zero-duration role should leave natural layout immediately, not
      // schedule a Motion frame that has no cancellable playback control.
      if (tokens.resize.duration === 0) { restore(); return }
      const preparation = interrupted || transient ? undefined : resizeAnticipation(tokens, from, to)
      if (preparation !== undefined) {
        control = animate(value, preparation, {
          type: 'tween', duration: tokens.resize.anticipationDuration, ease: 'easeOut',
          onUpdate: next => write(version, next),
          onComplete: () => spring(to, false, version),
        })
      } else {
        spring(to, to > from, version, transient, interrupted ? velocity : undefined)
      }
    },
    dispose() {
      restore()
      stopPreferences()
      window.removeEventListener('resize', restore)
    },
  })
}

/** Opt in only on controls whose actual text/size changes. The model updates
 * normally; the directive only animates the width of the existing native node. */
export const vContentResize: Directive<HTMLElement, ContentResizeKey> = {
  mounted(el, binding) { attach(el, keyOf(binding.value)) },
  beforeUpdate(el, binding) {
    if (keyOf(binding.value) !== keyOf(binding.oldValue)) mounted.get(el)?.before()
  },
  updated(el, binding: DirectiveBinding<ContentResizeKey>) {
    const animation = mounted.get(el)
    if (keyOf(binding.value) === undefined && animation) {
      animation.dispose()
      mounted.delete(el)
    } else if (keyOf(binding.value) !== keyOf(binding.oldValue) && animation) animation.after(isTransient(binding.value))
    else if (!animation && keyOf(binding.value) !== undefined) attach(el, keyOf(binding.value))
  },
  beforeUnmount(el) { mounted.get(el)?.dispose(); mounted.delete(el) },
}
