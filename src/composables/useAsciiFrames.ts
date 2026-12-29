import {computed, onMounted, onScopeDispose, ref, watch, type Ref} from 'vue'
import {asciiFrame, ASCII_FRAME_COUNT} from '@/utils/asciiArt'
import {milliseconds} from '@/utils/motion'
import {useMotionPreferences} from '@/motion/preferences'

/** One token-driven, visibility-aware clock per decorative ASCII mask. */
export function useAsciiFrames(element: Ref<HTMLElement | undefined>, source: Readonly<Ref<string>>) {
  const frame = ref(0)
  const art = computed(() => asciiFrame(source.value, frame.value))
  const {reduced} = useMotionPreferences()
  let inView = false
  let observer: IntersectionObserver | undefined
  let timer: number | undefined
  function sync() {
    if (timer !== undefined) window.clearInterval(timer)
    timer = undefined
    if (reduced.value) { frame.value = 0; return }
    if (!element.value || !inView || document.hidden) return
    const delay = milliseconds(getComputedStyle(element.value).getPropertyValue('--motion-ascii-frame'))
    if (delay > 0) timer = window.setInterval(() => { frame.value = (frame.value + 1) % ASCII_FRAME_COUNT }, delay)
  }
  watch(reduced, sync)
  watch(source, () => { frame.value = 0 })
  onMounted(() => {
    // The decoration must never prevent the application (including the manual
    // infinite-feed fallback) from mounting on browsers without this API.
    // Without visibility detection, retain the original mask without a timer.
    if (typeof IntersectionObserver !== 'function') return
    observer = new IntersectionObserver(entries => {
      inView = Boolean(entries[0]?.isIntersecting)
      sync()
    })
    if (element.value) observer.observe(element.value)
    document.addEventListener('visibilitychange', sync)
  })
  onScopeDispose(() => {
    observer?.disconnect()
    document.removeEventListener('visibilitychange', sync)
    if (timer !== undefined) window.clearInterval(timer)
  })
  return art
}
