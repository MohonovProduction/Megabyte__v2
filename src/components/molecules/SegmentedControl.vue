<script setup lang="ts" generic="T extends string | number | boolean">
import { nextTick, onMounted, onScopeDispose, ref, watch } from 'vue'
import { animate, useMotionValue } from 'motion-v'
import AppIcon from '@/components/atoms/AppIcon.vue'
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
const ink = ref<HTMLElement>()
const labels = ref<Target[]>([])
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
  // Counter-translate the decorative ink in the same frame so it never
  // travels with the pill; only the rounded clipping boundary moves.
  if (ink.value) ink.value.style.transform = `translate(${-x.get()}px, ${-y.get()}px)`
}
const unsubs = axes.map(axis => geometry[axis].on('change', paint))
function stop() {
  generation++
  controls.forEach(control => control.stop())
  controls = []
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
  const rect = (button: HTMLElement): Target => ({
    x: button.offsetLeft, y: button.offsetTop, width: button.offsetWidth, height: button.offsetHeight,
  })
  labels.value = [...host.querySelectorAll<HTMLElement>('button')].map(rect)
  const target = rect(selected)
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
        if (--pending === 0) controls = []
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

function labelStyle(index: number) {
  const box = labels.value[index]
  return box ? { left: box.x + 'px', top: box.y + 'px', width: box.width + 'px', height: box.height + 'px' }
    : { visibility: 'hidden' as const }
}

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
                { 'segmented-control--motion-ready': ready }]"
       role="group" :aria-label="props.label" @keydown="props.variant === 'icons' && navigateIcons($event)">
    <div v-show="ready" ref="indicator" class="segmented-control__indicator" aria-hidden="true">
      <div ref="ink" class="segmented-control__ink">
        <template v-if="props.variant === 'icons'">
          <span v-for="(option, index) in props.options" :key="String(option.value)"
                class="segmented-control__ink-label" :class="{ 'segmented-control__ink-label--disabled': option.disabled }"
                :style="labelStyle(index)">
            <AppIcon :name="option.icon"/>
          </span>
        </template>
        <template v-else>
          <span v-for="(option, index) in props.options" :key="String(option.value)"
                class="segmented-control__ink-label tw:type-badge" :class="{ 'segmented-control__ink-label--disabled': option.disabled }"
                :style="labelStyle(index)">{{ option.label }}</span>
        </template>
      </div>
    </div>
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
  overflow: hidden;
  color: var(--text-on-selected);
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

.segmented-control__ink {
  position: absolute;
  inset: 0 auto auto 0;
}
.segmented-control__ink-label {
  position: absolute;
  display: grid;
  place-items: center;
  text-align: center;
}
.segmented-control__ink-label--disabled { opacity: var(--opacity-disabled); }

/* Normal ink never transitions or blends. The opaque moving pill paints over
   it and clips a stationary, purely decorative layer of selected-color ink. */
.segmented-control--motion-ready :deep(.motion-control) {
  color: var(--text-primary);
  transition-property: opacity;
}
.segmented-control--motion-ready :deep(.motion-control:hover:not(:disabled)) {
  color: var(--text-primary);
}
.segmented-control--motion-ready :deep(.app-icon) {
  transition-property: none;
}

.segmented-control--icons :deep(.ds-button--segment:hover:not(:disabled):not([aria-pressed='true'])) {
  --control-surface: var(--border-subtle);
  color: var(--text-primary);
}
</style>
