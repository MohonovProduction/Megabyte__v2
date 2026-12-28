<script setup lang="ts" generic="T extends string | number | boolean">
import { nextTick, onMounted, onScopeDispose, ref, watch } from 'vue'
import { animate, useMotionValue } from 'motion-v'
import BaseChip from '@/components/atoms/BaseChip.vue'
import IconButton from '@/components/atoms/IconButton.vue'
import { segmentTransition, springTransition } from '@/motion/presets'
import { resolveMotionTokens } from '@/motion/tokens'
import { subscribeMotionPreferences } from '@/motion/preferences'

type Segment = { value: T; label: string; disabled?: boolean }
type IconSegment = Segment & { icon: string }
const props = defineProps<{ label: string } & (
  { variant?: 'text'; options: Segment[] } |
  { variant: 'icons'; options: IconSegment[] }
)>()
const model = defineModel<T>({required: true})

const group = ref<HTMLElement>()
const indicator = ref<HTMLElement>()
const ready = ref(false)
const moving = ref(false)
const geometry = {
  x: useMotionValue(0), y: useMotionValue(0),
  width: useMotionValue(0), height: useMotionValue(0),
}
type Axis = keyof typeof geometry
type Target = Record<Axis, number>
const axes = Object.keys(geometry) as Axis[]
let reduced = false
let generation = 0
let observer: ResizeObserver | undefined
let stopPreferences: (() => void) | undefined
let lastTarget: Target | undefined
let controls: ReturnType<typeof animate>[] = []
function paint() {
  const shape = indicator.value
  if (!shape) return
  const { x, y, width, height } = geometry
  shape.style.transform = `translate(${x.get()}px, ${y.get()}px)`
  shape.style.width = width.get() + 'px'
  shape.style.height = height.get() + 'px'
}
const unsubs = axes.map(axis => geometry[axis].on('change', paint))
function stop() {
  generation++
  controls.forEach(control => control.stop())
  controls = []
  moving.value = false
}
function sync(animateChange = false) {
  const host = group.value
  if (!host) return
  const selected = host.querySelector<HTMLElement>('button[aria-pressed="true"]')
  if (!selected || !host.isConnected || !selected.offsetWidth) {
    stop()
    lastTarget = undefined
    ready.value = false
    return
  }
  const target = { x: selected.offsetLeft, y: selected.offsetTop, width: selected.offsetWidth, height: selected.offsetHeight }
  if (lastTarget && axes.every(axis => lastTarget![axis] === target[axis]) && ready.value && !reduced) return
  lastTarget = target
  stop()
  const wasReady = ready.value
  ready.value = true
  if (!wasReady || !animateChange || reduced) {
    axes.forEach(axis => geometry[axis].jump(target[axis]))
    paint()
    return
  }
  const tokens = resolveMotionTokens(host)
  const changed = axes.filter(axis => Math.abs(geometry[axis].get() - target[axis]) > .01)
  if (!changed.length) return
  // Only horizontal travel may overshoot. Row changes / variable-size text labels
  // use a critically damped transition, preserving the existing group geometry.
  moving.value = true
  const version = generation
  let pending = changed.length
  for (const axis of changed) {
    const transition = axis === 'x'
      ? segmentTransition(tokens)
      : springTransition(tokens.segment.duration, 0)
    controls.push(animate(geometry[axis], target[axis], {
      ...transition,
      onComplete: () => {
        if (version !== generation) return
        if (--pending === 0) { moving.value = false; controls = [] }
      },
    }))
  }
}
function observe() {
  observer?.disconnect()
  if (!group.value) return
  observer = new ResizeObserver(() => sync(false))
  observer.observe(group.value)
  group.value.querySelectorAll('button').forEach(button => observer?.observe(button))
}
watch(model, () => sync(true), { flush: 'post' })
watch(() => props.options.map(option => [option.value, option.label, option.disabled]), async () => {
  await nextTick()
  observe()
  sync(false)
})
onMounted(async () => {
  stopPreferences = subscribeMotionPreferences(next => {
    reduced = next.reduced
    if (reduced) { lastTarget = undefined; sync(false) }
  })
  await nextTick()
  sync(false)
  observe()
})
onScopeDispose(() => { stop(); observer?.disconnect(); stopPreferences?.(); unsubs.forEach(unsub => unsub()) })

function navigateIcons(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const key = event.key
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return
  const host = event.currentTarget as HTMLElement
  const buttons = [...host.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
  const current = buttons.findIndex(button => button === event.target)
  if (current < 0) return

  // Arrow keys belong to the focused toggle group rather than its enclosing viewer.
  event.preventDefault()
  event.stopPropagation()
  const next = key === 'Home' ? 0 : key === 'End' ? buttons.length - 1
    : (current + (key === 'ArrowLeft' ? -1 : 1) + buttons.length) % buttons.length
  buttons[next]?.focus({ preventScroll: true })
  buttons[next]?.click()
}
</script>
<template>
  <div ref="group"
       class="segmented-control"
       :class="[props.variant === 'icons' ? 'segmented-control--icons tw:inline-flex tw:items-center tw:gap-1 tw:p-1 tw:rounded-pill tw:bg-control' : 'switches tw:flex tw:flex-wrap tw:items-center tw:gap-2',
                { 'segmented-control--motion-ready': ready, 'segmented-control--moving': moving }]"
       role="group" :aria-label="props.label" @keydown="props.variant === 'icons' && navigateIcons($event)">
    <div v-show="ready" ref="indicator" class="segmented-control__indicator" aria-hidden="true"/>
    <template v-if="props.variant === 'icons'">
      <IconButton v-for="option in props.options" :key="String(option.value)" variant="segment"
                  :icon="option.icon" :label="option.label" :title="option.label" :pressed="model === option.value"
                  :disabled="option.disabled" @click="model = option.value"/>
    </template>
    <template v-else>
      <BaseChip v-for="option in props.options" :key="String(option.value)" variant="segment" :label="option.label"
                :active="model === option.value" :disabled="option.disabled" @select="model = option.value"/>
    </template>
  </div>
</template>

<style scoped>
.segmented-control {
  --segment-indicator-layer: 1;
  --segment-label-layer: 2;
  position: relative;
  isolation: isolate;
}

.segmented-control__indicator {
  position: absolute;
  inset: 0 auto auto 0;
  border-radius: var(--radius-pill);
  background: var(--surface-selected);
  z-index: var(--segment-indicator-layer);
  pointer-events: none;
}

.segmented-control--motion-ready :deep(.motion-control) {
  --control-surface-layer: 0;
  isolation: auto;
}

.segmented-control--motion-ready.switches :deep(.motion-control[aria-pressed='true']) {
  --control-surface: var(--surface-control);
}

.segmented-control--motion-ready.segmented-control--icons :deep(.motion-control[aria-pressed='true']) {
  --control-surface: transparent;
}

.segmented-control--motion-ready :deep(.motion-control__content) {
  position: relative;
  z-index: var(--segment-label-layer);
}

/* While the pill slides, preserve readable labels on both the light background
   and the dark indicator. The original semantic text colors return at rest. */
.segmented-control--moving :deep(.motion-control:not(:disabled) .motion-control__content) {
  color: var(--text-on-selected);
  mix-blend-mode: difference;
}

.segmented-control--icons :deep(.ds-button--segment:hover:not(:disabled):not([aria-pressed='true'])) {
  --control-surface: var(--border-subtle);
  color: var(--text-primary);
}
</style>
