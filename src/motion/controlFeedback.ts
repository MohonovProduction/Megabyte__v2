import { animate, hover, useMotionValue } from 'motion-v'
import type { Directive, DirectiveBinding } from 'vue'
import { controlScale, controlTransition, type ControlPhase } from './presets'
import { resolveMotionTokens } from './tokens'
import { subscribeMotionPreferences } from './preferences'

type Binding = { enabled: boolean; blocked: boolean }
type Feedback = { update: (next: Binding) => void; dispose: () => void }
const mounted = new WeakMap<HTMLElement, Feedback>()

/** The native control stays stationary; only its painted surface and contents scale. */
function attach(el: HTMLElement, binding: DirectiveBinding<Binding>) {
  let settings = binding.value
  let hovered = false
  let pressed = false
  let reduced = false
  let preciseHover = false
  let disposed = false
  let pointer: number | undefined
  if (!settings.enabled) return
  const scale = useMotionValue(1)
  const stopChange = scale.on('change', value => el.style.setProperty('--control-visual-scale', String(value)))
  function detachPointer() {
    pointer = undefined
    window.removeEventListener('pointerup', pointerEnd, true)
    window.removeEventListener('pointercancel', pointerEnd, true)
    window.removeEventListener('blur', release)
  }
  function reset() {
    detachPointer()
    hovered = pressed = false
    scale.jump(1)
    el.style.removeProperty('--control-visual-scale')
  }
  function run(phase: ControlPhase) {
    if (disposed || !settings.enabled || settings.blocked || reduced) { reset(); return }
    // Only resolve design values at the interaction boundary, never per frame.
    const tokens = resolveMotionTokens(el)
    const target = controlScale(tokens, hovered, pressed, settings.blocked, reduced)
    if (scale.get() === target && scale.getVelocity() === 0) {
      // A quick tap can release before the press spring has rendered its first frame.
      // Cancel that pending spring instead of leaving the surface stuck at press scale.
      scale.stop()
      return
    }
    animate(scale, target, controlTransition(tokens, phase, reduced))
  }
  function release() {
    detachPointer()
    if (!pressed) return
    pressed = false
    run('release')
  }
  function pointerEnd(event: PointerEvent) {
    if (pointer === event.pointerId) release()
  }
  const pointerdown = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0 || reduced || settings.blocked || !settings.enabled) return
    detachPointer()
    pointer = event.pointerId
    pressed = true
    run('press')
    window.addEventListener('pointerup', pointerEnd, true)
    window.addEventListener('pointercancel', pointerEnd, true)
    window.addEventListener('blur', release)
  }
  const stopHover = hover(el, () => {
    if (preciseHover && !reduced && !settings.blocked && settings.enabled) {
      hovered = true
      run('hover')
    }
    return () => { hovered = false; pressed = false; detachPointer(); run('release') }
  })
  // Native keyboard/submit/click semantics remain completely untouched.
  const keydown = (event: KeyboardEvent) => {
    if ((event.key === 'Enter' || (event.key === ' ' && el.tagName === 'BUTTON')) &&
        !event.repeat && !reduced && !settings.blocked && settings.enabled) {
      pressed = true
      run('press')
    }
  }
  const keyup = (event: KeyboardEvent) => { if (event.key === ' ' || event.key === 'Enter') release() }
  el.addEventListener('pointerdown', pointerdown)
  el.addEventListener('lostpointercapture', release)
  el.addEventListener('click', release)
  el.addEventListener('keydown', keydown)
  el.addEventListener('keyup', keyup)
  el.addEventListener('blur', release)
  const stopPreferences = subscribeMotionPreferences(next => {
    const changed = reduced !== next.reduced || preciseHover !== next.preciseHover
    reduced = next.reduced
    preciseHover = next.preciseHover
    if (changed) reset()
  })
  mounted.set(el, {
    update(next) {
      const changed = settings.enabled !== next.enabled || settings.blocked !== next.blocked
      settings = next
      if (changed) reset()
    },
    dispose() {
      disposed = true
      stopHover()
      stopPreferences()
      el.removeEventListener('pointerdown', pointerdown)
      el.removeEventListener('lostpointercapture', release)
      el.removeEventListener('click', release)
      el.removeEventListener('keydown', keydown)
      el.removeEventListener('keyup', keyup)
      el.removeEventListener('blur', release)
      reset()
      stopChange()
    },
  })
}
export const vControlFeedback: Directive<HTMLElement, Binding> = {
  mounted: attach,
  updated(el, binding) {
    const feedback = mounted.get(el)
    if (feedback && !binding.value.enabled) {
      feedback.dispose()
      mounted.delete(el)
    } else if (feedback) feedback.update(binding.value)
    else if (binding.value.enabled) attach(el, binding)
  },
  beforeUnmount(el) { mounted.get(el)?.dispose(); mounted.delete(el) },
}
