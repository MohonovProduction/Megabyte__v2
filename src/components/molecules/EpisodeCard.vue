<script setup lang="ts">
import {formatEditorialDate} from '@/utils/editorialContent'
import {formatPodcastTime} from '@/utils/podcastTime'
import PodcastCover from '@/components/atoms/PodcastCover.vue'
import PodcastPlayButton from '@/components/atoms/PodcastPlayButton.vue'
import type {Episode, PlaybackStatus} from '@/types/content'

defineProps<{
  detail?: boolean
  hero?: boolean
  episode: Episode & { description?: string }
  status: PlaybackStatus
  current?: boolean
  duration?: number
}>()
defineEmits<{ toggle: [] }>()
</script>

<template>
  <article class="episode-card" :class="{ 'episode-detail': detail, 'episode-card--hero': hero }" :aria-current="current || undefined">
    <template v-if="hero">
      <PodcastPlayButton :status="status" :episode-title="episode.title" :disabled="!episode.source"
                         @toggle="$emit('toggle')"/>
      <RouterLink class="editorial-card tw:grid tw:gap-2 tw:min-w-0 tw:content-start" :to="{ name: 'podcast', params: { id: episode.seriesId } }">
        <h2 class="editorial-card__title">{{ episode.title }}</h2>
        <p v-if="episode.description?.trim()">{{ episode.description.trim() }}</p>
        <span v-if="status === 'error'" class="editorial-meta" role="status">Аудио недоступно. Попробуйте ещё раз.</span>
      </RouterLink>
    </template>
    <template v-else>
      <PodcastCover v-if="!detail" :src="episode.cover"/>
      <div class="episode-card__copy">
        <span v-if="!detail" class="editorial-meta">{{ episode.series }}</span>
        <h3>{{ episode.title }}</h3>
        <time v-if="detail" class="editorial-meta" :datetime="episode.date">{{ formatEditorialDate(episode.date) }}</time>
        <p v-if="status === 'error' || !episode.source" class="editorial-meta" role="status">Аудио недоступно. Попробуйте
          ещё раз.</p>
      </div>
      <PodcastPlayButton :status="status" :episode-title="episode.title" :disabled="!episode.source"
                         @toggle="$emit('toggle')"/>
      <time v-if="detail && duration !== undefined" class="episode-duration editorial-meta motion-reveal"
            :datetime="`PT${Math.floor(duration)}S`">{{ formatPodcastTime(duration) }}
      </time>
      <p v-if="detail && episode.description?.trim()" class="episode-description">{{ episode.description.trim() }}</p>
    </template>
  </article>
</template>

<style scoped>
.episode-card--hero {
  grid-template-columns: var(--size-tap) minmax(0, 1fr);
  align-items: start;
  padding: 0;
}
.episode-card--hero p { margin: 0; }

.episode-detail {
  grid-template-columns: var(--size-tap) minmax(0, 1fr) auto;
  align-items: start;
  gap: var(--space-2) var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-card);
  overflow-wrap: anywhere;
  transition: background-color var(--motion-ink) var(--motion-easing);
}

.episode-detail[aria-current] {
  background: var(--color-cover-placeholder);
}

.episode-detail .episode-card__copy {
  grid-column: 2;
  grid-row: 1;
}

.episode-detail .podcast-play-button {
  grid-column: 1;
  grid-row: 1;
}

.episode-duration {
  grid-area: 1 / 3;
  font-variant-numeric: tabular-nums;
}

.episode-card .episode-description {
  grid-column: 2 / -1;
  margin: 0;
  white-space: pre-line;
  font: var(--type-body);
}

@media (width < 768px) {
  .episode-detail {
    padding-inline: var(--space-2);
    column-gap: var(--space-2);
  }

  .episode-card .episode-description {
    grid-column: 1 / -1;
  }
}
</style>
