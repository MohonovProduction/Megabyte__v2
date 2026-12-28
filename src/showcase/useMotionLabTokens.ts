import { onMounted, shallowRef, watch, type Ref } from 'vue'
import { resolveMotionTokens, type MotionTokens } from '@/motion/tokens'

export function useMotionLabTokens(scope: Ref<HTMLElement | undefined>, profile: Ref<string>, reduced: Readonly<Ref<boolean>>) {
  const tokens = shallowRef<MotionTokens>()
  function read() {
    if (scope.value) tokens.value = resolveMotionTokens(scope.value)
  }
  onMounted(read)
  watch([profile, reduced], read, { flush: 'post' })
  return tokens
}
