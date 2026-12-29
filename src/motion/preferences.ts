import { onMounted, onScopeDispose, readonly, ref } from 'vue'

type MotionPreferences = { reduced: boolean; preciseHover: boolean }
type Listener = (state: MotionPreferences) => void
const listeners = new Set<Listener>()
let media: { reduction: MediaQueryList; pointer: MediaQueryList; sync: () => void } | undefined
/** Read the browser query itself when starting imperative work: the change
 * event may be delivered a frame after the actual media preference. */
export const currentMotionPreferences = (): MotionPreferences => ({
  reduced: media?.reduction.matches ?? false,
  preciseHover: media?.pointer.matches ?? false,
})

/** One shared pair of media queries for all controls and imperative transitions. */
export function subscribeMotionPreferences(listener: Listener) {
  if (!media) {
    const reduction = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pointer = window.matchMedia('(hover: hover) and (pointer: fine)')
    const sync = () => listeners.forEach(callback => callback(currentMotionPreferences()))
    media = { reduction, pointer, sync }
    reduction.addEventListener('change', sync)
    pointer.addEventListener('change', sync)
  }
  listeners.add(listener)
  listener(currentMotionPreferences())
  return () => {
    listeners.delete(listener)
    if (!listeners.size && media) {
      media.reduction.removeEventListener('change', media.sync)
      media.pointer.removeEventListener('change', media.sync)
      media = undefined
    }
  }
}

export function useMotionPreferences() {
  const reduced = ref(false)
  const preciseHover = ref(false)
  let dispose: (() => void) | undefined
  onMounted(() => {
    dispose = subscribeMotionPreferences(next => {
      reduced.value = next.reduced
      preciseHover.value = next.preciseHover
    })
  })
  onScopeDispose(() => dispose?.())
  return { reduced: readonly(reduced), preciseHover: readonly(preciseHover) }
}
