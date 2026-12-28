import { onMounted, onScopeDispose, readonly, ref } from 'vue'

/** One composable per motion scope; changes propagate even during a live transition. */
export function useMotionPreferences() {
  const reduced = ref(false)
  const preciseHover = ref(false)
  let dispose: (() => void) | undefined
  onMounted(() => {
    const reduction = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pointer = window.matchMedia('(hover: hover) and (pointer: fine)')
    const sync = () => {
      reduced.value = reduction.matches
      preciseHover.value = pointer.matches
    }
    sync()
    reduction.addEventListener('change', sync)
    pointer.addEventListener('change', sync)
    dispose = () => {
      reduction.removeEventListener('change', sync)
      pointer.removeEventListener('change', sync)
    }
  })
  onScopeDispose(() => dispose?.())
  return { reduced: readonly(reduced), preciseHover: readonly(preciseHover) }
}
