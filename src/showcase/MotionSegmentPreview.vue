<script setup lang="ts">
import { computed, nextTick, onMounted, onScopeDispose, ref } from 'vue'
import { motion } from 'motion-v'
import IconButton from '@/components/atoms/IconButton.vue'
import { segmentTransition } from '@/motion/presets'
import type { MotionTokens } from '@/motion/tokens'

const props = defineProps<{ tokens: MotionTokens; reduced: boolean }>()
const options = [
  { id: 'single', label: 'Одна страница', icon: 'article' },
  { id: 'spread', label: 'Две страницы', icon: 'menu_book' },
  { id: 'flip', label: 'Перелистывание', icon: 'auto_stories' },
]
const selected = ref(0)
const group = ref<HTMLElement>()
const x = ref(0)
const ready = ref(false)
const transition = computed(() => segmentTransition(props.tokens, props.reduced))
function measure() {
  const button = group.value?.querySelectorAll('button')[selected.value]
  if (button) x.value = button.offsetLeft
}
function select(index: number) {
  selected.value = index
  measure()
}
function navigate(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  const buttons = [...(group.value?.querySelectorAll('button') ?? [])]
  const current = buttons.findIndex(button => button === event.target)
  if (current < 0) return
  event.preventDefault()
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
    : (current + (event.key === 'ArrowLeft' ? -1 : 1) + options.length) % options.length
  buttons[next]?.focus({ preventScroll: true })
  select(next)
}
let observer: ResizeObserver | undefined
onMounted(async () => {
  await nextTick()
  measure()
  ready.value = true
  if (group.value) {
    observer = new ResizeObserver(measure)
    observer.observe(group.value)
  }
})
onScopeDispose(() => observer?.disconnect())
</script>

<template>
  <div ref="group" role="group" aria-label="Motion: режим PDF"
       class="motion-lab-segments tw:inline-flex tw:items-center tw:gap-1 tw:p-1 tw:rounded-pill tw:bg-control"
       @keydown="navigate">
    <motion.div v-if="ready" aria-hidden="true" class="motion-lab-segments__indicator"
                :initial="false" :animate="{ x }" :transition="transition"/>
    <IconButton v-for="(option, index) in options" :key="option.id" class="motion-lab-segments__button"
                variant="segment" :label="option.label" :title="option.label" :icon="option.icon"
                :pressed="selected === index" @click="select(index)"/>
  </div>
</template>

<style scoped>
.motion-lab-segments { position: relative; isolation: isolate; justify-self: start; }
.motion-lab-segments__indicator {
  position: absolute;
  inset-block-start: var(--space-1);
  inset-inline-start: 0;
  inline-size: var(--size-tap);
  block-size: var(--size-tap);
  border-radius: var(--radius-pill);
  background: var(--surface-selected);
  pointer-events: none;
  z-index: -1;
}
.motion-lab-segments .motion-lab-segments__button.ds-button,
.motion-lab-segments .motion-lab-segments__button.ds-button:hover:not(:disabled),
.motion-lab-segments .motion-lab-segments__button.ds-button[aria-pressed='true'] {
  --control-surface: transparent;
}
.motion-lab-segments .motion-lab-segments__button.ds-button[aria-pressed='true'] {
  color: var(--text-on-selected);
}
.motion-lab-segments .motion-lab-segments__button.ds-button:not([aria-pressed='true']) { color: var(--text-primary); }
</style>
