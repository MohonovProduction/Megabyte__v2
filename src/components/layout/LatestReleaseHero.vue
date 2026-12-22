<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type {RouteLocationRaw} from 'vue-router'
import MotionSwap from '@/components/atoms/MotionSwap.vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import IconButton from '@/components/atoms/IconButton.vue'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import PodcastCover from '@/components/atoms/PodcastCover.vue'
import {formatEditorialDate, webUrl} from '@/utils/editorialContent'

export type ReleaseHeroStage = 'loading' | 'ready' | 'empty' | 'error'
export type ReleaseHeroContent = { title: string; cover?: string; date?: string; series?: string }
const props = defineProps<{
  id: string
  format: 'newspaper' | 'newton' | 'podcast'
  label: string
  release?: ReleaseHeroContent
  releases?: ReleaseHeroContent[]
  status: ReleaseHeroStage
  captionBelow?: boolean
  coverTo?: (index: number) => RouteLocationRaw
  catalogLabel?: string
  catalogTo?: RouteLocationRaw
}>()
const index = defineModel<number>('index', { default: 0 })
const items = computed(() => props.releases ?? (props.release ? [props.release] : []))
const outgoing = ref<number>()
const direction = ref(1)
const failed = ref(new Set<number>())
const current = computed(() => items.value[index.value])
const date = computed(() => formatEditorialDate(current.value?.date))
const cards = computed(() => {
  const count = items.value.length
  const offsets = [0, -1, 1, -2, 2].slice(0, count)
  return (count ? offsets : [0]).map(offset => {
    const key = count ? (index.value + offset + count) % count : 0
    return { key, offset, src: webUrl(items.value[key]?.cover) }
  })
})

watch(items, () => {
  failed.value.clear()
  outgoing.value = undefined
  index.value = 0
})

function turn(step: number) {
  const count = items.value.length
  if (count < 2 || outgoing.value !== undefined) return
  index.value = (index.value + step + count) % count
}

watch(index, (next, previous) => {
  const count = items.value.length
  if (previous >= count || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  direction.value = (next - previous + count) % count <= count / 2 ? 1 : -1
  outgoing.value = previous
})

function tilt(event: PointerEvent) {
  if (event.pointerType === 'touch') return
  const stack = event.currentTarget as HTMLElement
  const rect = stack.getBoundingClientRect()
  stack.style.setProperty('--yaw', ((event.clientX - rect.left) / rect.width - .5) * 24 + 'deg')
  stack.style.setProperty('--pitch', (.5 - (event.clientY - rect.top) / rect.height) * 20 + 'deg')
}
</script>

<template>
  <section class="release-hero" :class="[`release-hero--${format}`, { 'release-hero--caption-below': captionBelow }]" :aria-labelledby="`${id}-heading`">
    <header :class="{ 'sr-only': coverTo }">
      <h2 :id="`${id}-heading`" class="sr-only">{{ label }}</h2>
      <div aria-live="polite" aria-atomic="true">
        <MotionSwap :state="current ? index : status">
          <div :key="current ? index : status">
            <p>{{ current?.title ?? 'Последний выпуск' }}</p>
            <p v-if="current"><slot name="subtitle">{{ current.series || date }}</slot></p>
          </div>
        </MotionSwap>
      </div>
    </header>

    <div class="release-hero__art" @keydown.left.prevent="turn(-1)" @keydown.right.prevent="turn(1)">
      <div class="stack" @pointermove="tilt">
        <div v-for="card in cards" :key="card.key" class="card" :aria-hidden="card.offset !== 0 || !coverTo"
             :class="{ leaving: outgoing === card.key, 'editorial-shimmer': status === 'loading' }"
             :style="{ '--side': card.offset, '--depth': Math.abs(card.offset), '--direction': direction }"
             @animationend.self="outgoing = undefined" @animationcancel.self="outgoing = undefined">
          <PodcastCover v-if="format === 'podcast'" :src="card.src" :loading="status === 'loading'"/>
          <DecodedImage v-else-if="card.src && !failed.has(card.key)" :src="card.src" alt="" loading="lazy"
                        @error="failed.add(card.key)"/>
          <AppIcon v-else-if="status !== 'loading'" name="newspaper" :size="32"/>
          <RouterLink v-if="coverTo && current && card.offset === 0" class="cover-link"
                      :to="coverTo(index)" :aria-label="`Читать выпуск — ${current.title}`" draggable="false"/>
        </div>
      </div>
      <template v-if="items.length > 1">
        <IconButton icon="chevron_left" label="Предыдущий выпуск" @click="turn(-1)"/>
        <IconButton icon="chevron_right" label="Следующий выпуск" @click="turn(1)"/>
      </template>
    </div>

    <p v-if="current?.series && !captionBelow" :key="date" class="meta motion-reveal">{{ date }}</p>
    <p v-else-if="!current" class="meta" role="status">
      {{ status === 'loading' ? 'Загружаем выпуск…' : status === 'error' ? 'Не удалось загрузить выпуск.' : 'Опубликованных выпусков пока нет.' }}
    </p>
    <slot v-if="current" name="timeline"/>
    <div class="actions">
      <slot v-if="current" name="action" :index="index"/>
      <RouterLink v-if="catalogTo && catalogLabel" class="editorial-button" :to="catalogTo">{{ catalogLabel }}</RouterLink>
    </div>
  </section>
</template>

<style scoped>
.release-hero {
  --ratio: var(--paper-cover-frame);
  display: grid;
  justify-items: center;
  text-align: center;
  gap: var(--space-4);
  padding-block: var(--space-4);
  grid-template-columns: minmax(0, 1fr);
  color: var(--color-ink);
  overflow: clip;
}
.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-2); }
.release-hero--newspaper { --ratio: var(--paper-ratio); }
.release-hero--newton .stack { width: min(64.7%, (100% - 8rem) * 1.06); }
.release-hero--podcast { --ratio: var(--cover-square); }
.release-hero--caption-below .release-hero__art { grid-row: 1; }
.release-hero--caption-below header { font: var(--type-card); letter-spacing: normal; }
.release-hero--caption-below header p + p { margin-top: var(--space-2); font: var(--type-body); }
header {
  max-width: min(94%, 38rem);
  overflow-wrap: anywhere;
  font: var(--type-reader-heading);
  font-size: clamp(1.5rem, 5vw, 2.25rem);
  line-height: 1.05;
  letter-spacing: -.035em;
}
p, h2 { margin: 0; }
header p + p, .meta { color: var(--color-muted); }
.meta { font: var(--type-meta); }
.release-hero__art {
  position: relative;
  width: min(var(--release-art-width, 25rem), 100%);
  padding-block: var(--space-5);
}
.stack {
  width: min(61%, calc(100% - 8rem));
  margin: auto;
  position: relative;
  aspect-ratio: var(--ratio);
  perspective: 950px;
}
.card {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: var(--color-cover-placeholder);
  box-shadow: var(--shadow-paper);
  z-index: calc(3 - var(--depth));
  transform: translateX(calc(var(--side) * 9%)) rotate(calc(var(--side) * 2.5deg))
    scale(calc(1 - var(--depth) * .1));
}
.cover-link { position: absolute; inset: 0; }
.card:has(.cover-link:focus-visible) {
  outline: var(--focus-width) solid var(--color-accent);
  outline-offset: var(--space-1);
}
.release-hero--podcast .card { border-radius: 6% / 4.5%; }
.card > :is(img, .podcast-cover) {
  width: 100%;
  height: 100%;
  min-height: 0;
  object-fit: cover;
  border-radius: inherit;
}
.release-hero__art button {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
}
.release-hero__art button:first-of-type { left: 0; }
.release-hero__art button:last-of-type { right: 0; }
@media (prefers-reduced-motion: no-preference) {
  .card { transition: transform var(--motion-panel) var(--motion-easing); }
  .stack:hover .card:first-child {
    transform: rotateX(var(--pitch, 0deg)) rotateY(var(--yaw, 0deg)) scale(1.09);
    transition-duration: var(--motion-feedback);
  }
  .card.leaving { animation: flip var(--motion-flip) var(--motion-symmetric); }
  @keyframes flip {
    0% { transform: none; z-index: 4; }
    48% { transform: translateX(calc(-90% * var(--direction))) rotateY(calc(68deg * var(--direction))); z-index: 4; }
    50% { z-index: 1; }
  }
}
</style>
