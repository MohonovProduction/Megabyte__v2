<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {formatPodcastTime} from '@/utils/podcastTime'

const props = withDefaults(defineProps<{
  duration?: number
  position?: number
  available?: boolean
  label?: string
}>(), {available: true, label: 'Позиция воспроизведения'})
const emit = defineEmits<{ seek: [position: number] }>()

const duration = computed(() => Number.isFinite(props.duration) && props.duration! > 0 ? props.duration : undefined)
const enabled = computed(() => props.available && duration.value !== undefined)
const rail = ref<HTMLElement>()
const preview = ref<number>()
const current = computed(() => clamp(preview.value ?? props.position ?? 0))
const percentage = computed(() => duration.value ? current.value / duration.value * 100 : 0)
let pointer: number | undefined
let capture: HTMLElement | undefined

const units = (['hour', 'minute', 'second'] as const).map(unit =>
    new Intl.NumberFormat('ru', {style: 'unit', unit, unitDisplay: 'long'}),
)
const valueText = computed(() => {
  const total = Math.floor(current.value)
  const amounts = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60]
  return amounts.flatMap((amount, index) => amount || index === 2 ? units[index]!.format(amount) : []).join(' ')
})

function clamp(position: number) {
  const finite = Math.max(0, Number.isFinite(position) ? position : 0)
  return duration.value === undefined ? finite : Math.min(duration.value, finite)
}

function pointerValue(event: PointerEvent) {
  const bounds = rail.value?.getBoundingClientRect()
  if (!bounds || !bounds.width) return current.value
  return clamp((event.clientX - bounds.left) / bounds.width * (duration.value ?? 0))
}

function start(event: PointerEvent) {
  if (!enabled.value || !event.isPrimary || event.button !== 0 || pointer !== undefined) return
  const target = event.currentTarget as HTMLElement
  pointer = event.pointerId
  capture = target
  target.setPointerCapture(event.pointerId)
  if (event.pointerType === 'mouse') target.focus({preventScroll: true})
  preview.value = pointerValue(event)
}

function move(event: PointerEvent) {
  if (pointer === event.pointerId) preview.value = pointerValue(event)
}

function reset() {
  const active = pointer
  pointer = undefined
  preview.value = undefined
  if (active !== undefined && capture?.hasPointerCapture(active)) capture.releasePointerCapture(active)
  capture = undefined
}

function cancel(event: PointerEvent) {
  if (pointer === event.pointerId) reset()
}

function finish(event: PointerEvent) {
  if (pointer !== event.pointerId) return
  const value = pointerValue(event)
  reset()
  if (enabled.value) emit('seek', value)
}

function key(event: KeyboardEvent) {
  if (!enabled.value) return
  let value: number
  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowDown':
      value = current.value - 5;
      break
    case 'ArrowRight':
    case 'ArrowUp':
      value = current.value + 5;
      break
    case 'Home':
      value = 0;
      break
    case 'End':
      value = duration.value!;
      break
    default:
      return
  }
  event.preventDefault()
  emit('seek', clamp(value))
}

watch([duration, enabled], reset)
</script>

<template>
  <div class="podcast-timeline tw:grid tw:items-center tw:gap-x-2 tw:min-w-0 tw:min-h-tap tw:type-meta tw:text-muted tw:tabular-nums" :class="{ 'podcast-timeline--enabled': enabled, 'podcast-timeline--preview': preview !== undefined }"
       :style="{ '--seek-progress': percentage + '%' }">
    <span class="podcast-timeline__time" aria-hidden="true">{{ formatPodcastTime(current) }}</span>
    <div class="podcast-timeline__control tw:flex tw:items-center tw:min-w-0 tw:min-h-tap tw:rounded-small" :role="enabled ? 'slider' : undefined"
         :tabindex="enabled ? 0 : undefined" :aria-label="enabled ? label : undefined"
         :aria-valuemin="enabled ? 0 : undefined" :aria-valuemax="enabled ? duration : undefined"
         :aria-valuenow="enabled ? current : undefined" :aria-valuetext="enabled ? valueText : undefined"
         @keydown="key" @pointerdown="start" @pointermove="move" @pointerup="finish"
         @pointercancel="cancel" @lostpointercapture="cancel">
      <span ref="rail" class="podcast-timeline__rail tw:relative tw:flex-1 tw:rounded-pill tw:bg-subtle" aria-hidden="true"><span class="podcast-timeline__fill"/><span class="podcast-timeline__thumb"/></span>
    </div>
    <span class="podcast-timeline__time podcast-timeline__total tw:justify-self-end" aria-hidden="true">{{
        duration === undefined ? '—' : formatPodcastTime(duration)
      }}</span>
    <span v-if="!enabled" class="sr-only">
      {{
        'Текущая позиция: ' + formatPodcastTime(current) + '. ' + (duration === undefined ? 'Длительность неизвестна. Перемотка недоступна.' : 'Перемотка недоступна. Длительность: ' + formatPodcastTime(duration))
      }}
    </span>
  </div>
</template>

<style scoped>
.podcast-timeline {
  --seek-thumb: var(--space-3);
  --seek-rail: var(--space-1);
  grid-template-columns: minmax(7ch, auto) minmax(var(--size-tap), 1fr) minmax(7ch, auto);
}

.podcast-timeline--enabled .podcast-timeline__control {
  cursor: pointer;
  touch-action: pan-y pinch-zoom;
  user-select: none;
}

.podcast-timeline--preview .podcast-timeline__control {
  cursor: grabbing;
}

.podcast-timeline__control:focus-visible {
  outline: var(--focus-width) solid var(--focus-color);
  outline-offset: 0;
}

.podcast-timeline__rail {
  margin-inline: calc(var(--seek-thumb) / 2);
  block-size: var(--seek-rail);
}

.podcast-timeline__fill {
  position: absolute;
  inset: 0 auto 0 0;
  inline-size: var(--seek-progress);
  border-radius: inherit;
  background: var(--surface-accent);
}

.podcast-timeline__thumb {
  opacity: 0;
  position: absolute;
  inset: 50% auto auto var(--seek-progress);
  inline-size: var(--seek-thumb);
  block-size: var(--seek-thumb);
  border-radius: var(--radius-pill);
  background: var(--surface-accent);
  transform: translate(-50%, -50%);
}

.podcast-timeline--enabled .podcast-timeline__thumb {
  opacity: 1;
}

@media (prefers-reduced-motion: no-preference) {
  .podcast-timeline:not(.podcast-timeline--preview) .podcast-timeline__fill {
    transition: inline-size var(--motion-progress) linear;
  }

  .podcast-timeline:not(.podcast-timeline--preview) .podcast-timeline__thumb {
    transition: left var(--motion-progress) linear, opacity var(--motion-ink) var(--motion-easing);
  }
}
</style>
