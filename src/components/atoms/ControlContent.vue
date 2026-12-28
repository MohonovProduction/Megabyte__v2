<script setup lang="ts">
import { onMounted, onScopeDispose, ref, watch } from 'vue'
import { resolveMotionTokens } from '@/motion/tokens'
import { subscribeMotionPreferences } from '@/motion/preferences'

// The real slot always renders the current state and determines natural size.
// At most one inert snapshot may fade out before the current value fades in.
// Never keep multiple keyed Vue leave transitions alive during interruption.
const props = defineProps<{ state: string | number | boolean }>()
const value = ref<HTMLElement>()
const snapshot = ref<HTMLElement>()
let reduced = false
let outgoing: { node: Node; opacity: number } | undefined
let animations: Animation[] = []
let generation = 0

function reset() {
  generation++
  animations.forEach(animation => animation.cancel())
  animations = []
  snapshot.value?.replaceChildren()
  outgoing = undefined
}

watch(() => props.state, () => {
  const current = value.value, previous = snapshot.value
  let next: typeof outgoing
  if (!reduced && current && previous) {
    // When interrupted, retain only the layer actually visible right now.
    const oldOpacity = Number(getComputedStyle(previous).opacity)
    const currentOpacity = Number(getComputedStyle(current).opacity)
    const old = previous.firstElementChild
    if (old && oldOpacity > 0) next = { node: old.cloneNode(true), opacity: oldOpacity }
    else if (currentOpacity > 0) next = { node: current.cloneNode(true), opacity: currentOpacity }
  }
  reset()
  outgoing = next
}, { flush: 'pre' })

watch(() => props.state, () => {
  const current = value.value, previous = snapshot.value
  if (reduced || !current || !previous) return
  const tokens = resolveMotionTokens(current)
  const duration = tokens.contentSwap * 1000
  if (!duration) return
  const easing = getComputedStyle(current).getPropertyValue('--motion-easing').trim()
  const version = generation
  // Fade out within the first third; only then reveal the latest value.
  // A low-opacity interrupted snapshot has a proportionally shorter exit.
  const exit = outgoing ? duration / 3 * outgoing.opacity : 0
  if (outgoing && exit > 0) {
    previous.replaceChildren(outgoing.node)
    const vanish = previous.animate([{ opacity: outgoing.opacity }, { opacity: 0 }],
      { duration: exit, easing, fill: 'both' })
    animations.push(vanish)
    vanish.onfinish = () => {
      if (version === generation) previous.replaceChildren()
    }
  }
  outgoing = undefined
  const appear = current.animate([{ opacity: 0 }, { opacity: 1 }],
    { delay: exit, duration: duration - exit, easing, fill: 'both' })
  animations.push(appear)
  appear.onfinish = () => { if (version === generation) reset() }
}, { flush: 'post' })

let stopPreferences: (() => void) | undefined
onMounted(() => {
  stopPreferences = subscribeMotionPreferences(next => {
    reduced = next.reduced
    if (reduced) reset()
  })
})
onScopeDispose(() => { reset(); stopPreferences?.() })
</script>

<template>
  <span class="control-content" aria-hidden="true">
    <span ref="value" class="control-content__value"><slot/></span>
    <span ref="snapshot" class="control-content__snapshot" aria-hidden="true" inert/>
  </span>
</template>

<style scoped>
.control-content, .control-content__value, .control-content__snapshot {
  display: inline-flex;
  min-inline-size: 0;
  align-items: center;
  justify-content: center;
  gap: inherit;
}
.control-content { position: relative; }
.control-content__snapshot {
  position: absolute;
  inset: 0;
  pointer-events: none;
  white-space: nowrap;
}
</style>
