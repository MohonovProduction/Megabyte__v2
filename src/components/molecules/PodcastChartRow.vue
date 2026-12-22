<script setup lang="ts">
import PodcastCover from '@/components/atoms/PodcastCover.vue'
import PodcastPlayButton from '@/components/atoms/PodcastPlayButton.vue'
import { formatPodcastTime } from '@/utils/podcastTime'
import type { Episode, PlaybackStatus } from '@/types/content'

defineProps<{ episode: Episode; seriesId?: number; status: PlaybackStatus; position: number; duration?: number; current?: boolean }>()
defineEmits<{ toggle: [] }>()
</script>

<template>
  <li class="podcast-chart__row" :aria-current="current ? 'true' : undefined">
    <div class="podcast-chart__row-control">
      <span class="podcast-chart__row-number editorial-meta" aria-hidden="true">{{ position }}</span>
      <PodcastPlayButton variant="plain" :status="status" :episode-title="episode.title"
                         :disabled="!episode.source" @toggle="$emit('toggle')"/>
    </div>
    <PodcastCover :src="episode.cover"/>
    <span class="podcast-chart__title">{{ episode.title }}</span>
    <RouterLink v-if="seriesId" class="editorial-meta podcast-chart__series"
                :to="{ name: 'podcast', params: { id: seriesId } }">{{ episode.series }}</RouterLink>
    <span v-else class="editorial-meta podcast-chart__series">{{ episode.series }}</span>
    <time v-if="duration !== undefined" class="editorial-meta podcast-chart__duration"
          :datetime="`PT${Math.floor(duration)}S`" :aria-label="`Длительность: ${formatPodcastTime(duration)}`">
      {{ formatPodcastTime(duration) }}
    </time>
  </li>
</template>
