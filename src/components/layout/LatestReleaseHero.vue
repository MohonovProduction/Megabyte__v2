<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import AppIcon from '@/components/atoms/AppIcon.vue'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import PodcastCover from '@/components/atoms/PodcastCover.vue'
import { formatEditorialDate, webUrl } from '@/utils/editorialContent'

export type ReleaseHeroStage = 'loading' | 'ready' | 'empty' | 'error'
export type ReleaseHeroContent = { title: string; cover?: string; date?: string; series?: string }
const props = defineProps<{
  id: string
  format: 'newspaper' | 'newton' | 'podcast'
  label: string
  release?: ReleaseHeroContent
  status: ReleaseHeroStage
  catalogLabel: string
  catalogTo: RouteLocationRaw
}>()
const failed = ref(false)
const coverRatio = ref<number>()
const source = computed(() => webUrl(props.release?.cover))
const date = computed(() => formatEditorialDate(props.release?.date))
watch(source, () => {
  failed.value = false
  coverRatio.value = undefined
})

function readCoverSize(event: Event) {
  const img = event.currentTarget as HTMLImageElement
  if (img.naturalWidth > 0 && img.naturalHeight > 0) coverRatio.value = img.naturalWidth / img.naturalHeight
}
</script>

<template>
  <section class="release-hero" :class="`release-hero--${format}`" :aria-label="label">
    <div class="release-hero__art" aria-hidden="true">
      <div class="release-hero__stack">
        <div class="release-hero__media" :style="coverRatio ? { '--release-intrinsic-ratio': coverRatio } : undefined">
          <span class="release-hero__layer release-hero__layer--rear"/>
          <span class="release-hero__layer release-hero__layer--middle"/>
          <div class="release-hero__front"
               :class="{ 'release-hero__front--loading editorial-shimmer': status === 'loading' && format !== 'podcast' }">
            <PodcastCover v-if="format === 'podcast'" :src="source" :loading="status === 'loading'"/>
            <DecodedImage v-else-if="source && !failed" :src="source" alt="" loading="lazy"
                          @load="readCoverSize" @error="failed = true"/>
            <AppIcon v-else-if="status !== 'loading'" name="newspaper" class="release-hero__placeholder" :size="32"/>
          </div>
        </div>
      </div>
    </div>

    <div class="release-hero__copy">
      <h2 :id="`${id}-heading`" class="release-hero__title">{{ release?.title ?? 'Последний выпуск' }}</h2>
      <p v-if="release?.series || date" class="release-hero__meta">
        <span v-if="release?.series">{{ release.series }}</span>
        <time v-if="date" :datetime="release?.date">{{ date }}</time>
      </p>
      <p v-else-if="!release" class="release-hero__meta" role="status">
        {{ status === 'loading' ? 'Загружаем выпуск…' : status === 'error' ? 'Не удалось загрузить выпуск.' : 'Опубликованных выпусков пока нет.' }}
      </p>
      <div class="release-hero__actions">
        <slot v-if="release" name="action"/>
        <RouterLink class="release-hero__catalog" :to="catalogTo">
          <span>{{ catalogLabel }}</span><AppIcon name="arrow_forward" :size="20"/>
        </RouterLink>
      </div>
    </div>
  </section>
</template>

<style scoped>
.release-hero {
  --release-art-width: 13rem;
  --release-cover-ratio: var(--paper-cover-frame);
  --release-shadow: var(--shadow-paper);
  --release-radius: 0;
  --release-intrinsic-ratio: var(--release-cover-ratio);
  display: grid;
  grid-template-areas: "art" "copy";
  align-items: center;
  gap: var(--section-content-gap);
  min-inline-size: 0;
  padding: var(--space-4);
  color: var(--color-ink);
}
.release-hero--newspaper { --release-cover-ratio: var(--paper-ratio); }
.release-hero--podcast {
  --release-cover-ratio: var(--cover-square);
  --release-radius: var(--radius-small);
}
.release-hero__art {
  grid-area: art;
  display: grid;
  place-items: center;
  min-inline-size: 0;
  padding: var(--space-8) var(--space-6);
}
.release-hero__stack {
  display: grid;
  place-items: center;
  inline-size: min(100%, var(--release-art-width));
  aspect-ratio: var(--release-cover-ratio);
  container-type: size;
}
.release-hero__media {
  position: relative;
  isolation: isolate;
  inline-size: min(100%, calc(100cqh * var(--release-intrinsic-ratio)));
  aspect-ratio: var(--release-intrinsic-ratio);
}
.release-hero__layer, .release-hero__front {
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: var(--release-radius);
}
.release-hero__layer { background: var(--color-cover-placeholder); }
.release-hero__layer--middle { background: var(--color-surface); }
.release-hero--podcast .release-hero__layer { background: var(--color-line); }
.release-hero--podcast .release-hero__layer--rear { transform: translate(var(--space-2), var(--space-1)) rotate(4deg); }
.release-hero--podcast .release-hero__layer--middle {
  background: color-mix(in srgb, var(--color-ink) 14%, var(--color-surface));
  transform: translate(calc(-1 * var(--space-2)), var(--space-1)) rotate(-4deg);
}
.release-hero__front {
  display: grid;
  place-items: center;
  contain: paint;
  overflow: hidden;
  color: var(--color-muted);
  background: var(--color-surface);
  box-shadow: var(--release-shadow);
}
.release-hero__front :is(img, .podcast-cover) {
  inline-size: 100%;
  block-size: 100%;
  object-fit: contain;
}
.release-hero__front :deep(.podcast-cover .editorial-cover__surface) {
  inset: 0;
  border-radius: inherit;
  transform: none;
}
.release-hero__front :deep(.podcast-cover img) { object-fit: contain; object-position: center; }
.release-hero__front--loading { background: var(--color-cover-placeholder); }
.release-hero__front .podcast-cover { pointer-events: none; border-radius: inherit; }
.release-hero__copy { grid-area: copy; display: grid; align-content: center; gap: var(--space-3); min-inline-size: 0; overflow-wrap: anywhere; }
.release-hero__title, .release-hero__meta { margin: 0; }
.release-hero__meta { font: var(--type-meta); color: var(--color-muted); }
.release-hero__title { font: var(--type-reader-heading); }
.release-hero__meta, .release-hero__actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2) var(--space-3); }
.release-hero__actions { margin-block-start: var(--space-1); }
.release-hero__actions :slotted(.editorial-button), .release-hero__catalog {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-block-size: var(--size-tap);
  text-align: start;
}
.release-hero__actions :slotted(.editorial-button) {
  background: var(--color-ink);
  color: var(--color-surface);
}
.release-hero__actions :slotted(.editorial-button:hover) { background: var(--color-accent); }
.release-hero__catalog {
  border-radius: var(--radius-small);
  padding-inline: var(--space-2);
  color: var(--color-ink);
  font: var(--type-badge);
}
.release-hero__catalog:hover { color: var(--color-accent); }
@media (min-width: 768px) {
  .release-hero {
    --release-art-width: 15rem;
    grid-template-areas: "copy art";
    grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
    gap: var(--space-6);
    padding: var(--space-6);
  }
  .release-hero__art { padding: var(--space-10) var(--space-8); }
}
@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  .release-hero__layer, .release-hero__front { transition: transform var(--motion-list) var(--motion-easing); }
  .release-hero__media:hover .release-hero__layer--rear { transform: translate(var(--space-3), var(--space-1)) rotate(5deg); }
  .release-hero__media:hover .release-hero__layer--middle { transform: translate(calc(-1 * var(--space-3)), var(--space-1)) rotate(-4deg); }
  .release-hero__media:hover .release-hero__front { transform: translateY(calc(-1 * var(--space-1))); }
}
</style>
