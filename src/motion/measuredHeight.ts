import { animate, useMotionValue } from 'motion-v'
import { onMounted, onScopeDispose, type Ref } from 'vue'
import { spatialTransition, type SpatialRole } from './presets'
import { resolveMotionTokens } from './tokens'
import { subscribeMotionPreferences } from './preferences'

/** Actual block size, not a transformed client rectangle. These frames have
 * natural-size children and a border-box layout. */
function height(host: HTMLElement) {
  const size = Number.parseFloat(getComputedStyle(host).blockSize)
  return Number.isFinite(size) ? size : host.offsetHeight
}

export function useMeasuredHeight(frame: Ref<HTMLElement | undefined>, role: SpatialRole) {
  const value = useMotionValue(0)
  let host: HTMLElement | undefined
  let original = ''
  let observer: ResizeObserver | undefined
  let control: ReturnType<typeof animate> | undefined
  let transition: ReturnType<typeof spatialTransition> | undefined
  let goal: number | undefined
  let deadline = 0
  let reduced = false
  let watchingViewport = false
  let generation = 0
  let stopPreferences: (() => void) | undefined
  const stopWrite = value.on('change', next => {
    if (host) host.style.blockSize = Math.max(0, next) + 'px'
  })

  function restore() {
    generation++
    control?.stop()
    control = undefined
    observer?.disconnect()
    observer = undefined
    if (watchingViewport) {
      window.removeEventListener('resize', restore)
      watchingViewport = false
    }
    if (host) {
      host.style.blockSize = original
      host.removeAttribute('data-spatial-resizing')
    }
    host = undefined
    goal = undefined
    transition = undefined
  }

  function natural(element: HTMLElement) {
    const current = element.style.blockSize
    element.style.blockSize = original
    const target = height(element)
    element.style.blockSize = current
    return target
  }

  function drive(from: number, to: number, duration: number) {
    const element = host
    if (!element || !transition || !duration || Math.abs(to - from) < 1) return restore()
    generation++
    control?.stop()
    const version = generation
    goal = to
    value.jump(from)
    element.style.blockSize = from + 'px'
    element.setAttribute('data-spatial-resizing', '')
    if (!watchingViewport) {
      window.addEventListener('resize', restore, {passive:true})
      watchingViewport = true
    }
    deadline = performance.now() + duration * 1000
    control = animate(value, to, {
      ...transition, duration,
      onComplete: () => {
        if (version !== generation || host !== element) return
        const latest = natural(element)
        // A late image or asynchronous panel can change the goal while the
        // earlier tween is settling. Do not release into a different size.
        if (Math.abs(latest - to) >= 1 && transition) drive(value.get(), latest, transition.duration)
        else restore()
      },
    })
  }

  function observe() {
    observer?.disconnect()
    const element = host
    if (!element || typeof ResizeObserver === 'undefined') return
    // Watch only direct children, only while the host is resizing. Observing
    // the animated host itself would create a feedback loop.
    observer = new ResizeObserver(() => {
      if (host !== element || reduced || !transition || !control) return
      if (!element.isConnected || !element.offsetWidth) return restore()
      const latest = natural(element)
      if (goal !== undefined && Math.abs(latest - goal) < 1) return
      const remaining = (deadline - performance.now()) / 1000
      drive(height(element), latest, remaining > 0 ? remaining : transition.duration)
    })
    for (const child of element.children) observer.observe(child)
  }

  function capture() {
    const element = frame.value
    if (reduced || !element?.isConnected || !element.offsetWidth) return undefined
    return height(element)
  }

  function play(from: number | undefined) {
    const element = frame.value
    if (from === undefined || reduced || !element?.isConnected || !element.offsetWidth) return restore()
    if (host !== element) {
      restore()
      host = element
      original = element.style.blockSize
    }
    const target = natural(element)
    if (control && goal !== undefined && Math.abs(goal - target) < 1) {
      observe()
      return
    }
    transition = spatialTransition(resolveMotionTokens(element), role, reduced)
    if (!transition.duration || Math.abs(target - from) < 1) return restore()
    drive(from, target, transition.duration)
    observe()
  }

  onMounted(() => {
    stopPreferences = subscribeMotionPreferences(next => {
      reduced = next.reduced
      if (reduced) restore()
    })
  })
  onScopeDispose(() => {
    restore()
    stopWrite()
    stopPreferences?.()
  })
  return { capture, play, restore }
}
