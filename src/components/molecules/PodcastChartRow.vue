<script setup lang="ts">
import PodcastCover from '@/components/atoms/PodcastCover.vue'
import PodcastPlayButton from '@/components/atoms/PodcastPlayButton.vue'
import {formatPodcastTime} from '@/utils/podcastTime'
import type {Episode, PlaybackStatus} from '@/types/content'

const props = defineProps<{
  episode: Episode;
  seriesId?: number;
  status: PlaybackStatus;
  position: number;
  duration?: number;
  current?: boolean;
  layout?: 'chart' | 'release'
}>()
const emit = defineEmits<{ toggle: [] }>()
function activateRelease(event: MouseEvent) {
  if (props.layout !== 'release' || !props.episode.source) return
  const target = event.target as HTMLElement | null
  if (target?.closest('button, a')) return
  emit('toggle')
}
</script>

<template>
  <li class="podcast-chart__row" :class="{ 'podcast-chart__row--release': layout === 'release' }" :aria-current="current ? 'true' : undefined"
      :data-action-active="status !== 'idle' ? '' : undefined" @click="activateRelease">
    <div class="podcast-chart__row-control">
      <span class="podcast-chart__row-number editorial-meta" aria-hidden="true">{{ position }}</span>
      <PodcastPlayButton variant="plain" :status="status" :episode-title="episode.title"
                         :disabled="!episode.source" @toggle="$emit('toggle')"/>
    </div>
    <PodcastCover :src="episode.cover"/>
    <span class="podcast-chart__title">{{ episode.title }}</span>
    <RouterLink v-if="seriesId" class="editorial-meta podcast-chart__series"
                :to="{ name: 'podcast', params: { id: seriesId } }">{{ episode.series }}
    </RouterLink>
    <span v-else class="editorial-meta podcast-chart__series">{{ episode.series }}</span>
    <time v-if="duration !== undefined" class="editorial-meta podcast-chart__duration"
          :datetime="`PT${Math.floor(duration)}S`" :aria-label="`Длительность: ${formatPodcastTime(duration)}`">
      {{ formatPodcastTime(duration) }}
    </time>
  </li>
</template>


<style scoped>
.podcast-chart__row--release {
  position: relative;
  grid-template-columns: var(--size-tap) var(--episode-cover) minmax(0, 1fr) auto;
  gap: var(--space-1) var(--space-2);
  padding-block: var(--space-4);
}

.podcast-chart__row--release .podcast-chart__row-control,
.podcast-chart__row--release .podcast-cover,
.podcast-chart__row--release .podcast-chart__duration {
  grid-row: 1 / span 2;
  align-self: center;
}

.podcast-chart__row--release .podcast-chart__duration {
  grid-column: 4;
}

.podcast-chart__row--release .podcast-chart__title {
  grid-column: 3;
  align-self: end;
}

.podcast-chart__row--release .podcast-chart__series {
  grid-area: 2 / 3;
  align-self: start;
  min-height: 0;
  min-block-size: 0;
}

.podcast-chart__row--release[aria-current] {
  background: var(--surface-control);
}

.podcast-chart__row--release a.podcast-chart__series {
  position: relative;
  justify-self: start;
  z-index: 1;
  transition: color var(--motion-ink) var(--motion-easing);
}

.podcast-chart__row--release a.podcast-chart__series:is(:hover, :focus-visible) {
  color: var(--surface-accent);
  text-decoration: underline;
}

.podcast-chart__row--release:has(.podcast-play-button:not(:disabled)) { cursor: pointer; }
</style>
