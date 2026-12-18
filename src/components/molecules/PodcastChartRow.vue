<script setup lang="ts">
import PodcastCover from '@/components/atoms/PodcastCover.vue'
import PodcastPlayButton from '@/components/atoms/PodcastPlayButton.vue'
import type { Episode, PlaybackStatus } from '@/types/content'

defineProps<{ episode: Episode; status: PlaybackStatus; current?: boolean }>()
defineEmits<{ toggle: [] }>()
</script>

<template>
  <li class="podcast-chart__row" :aria-current="current ? 'true' : undefined">
    <PodcastCover :src="episode.cover"/>
    <span class="podcast-chart__title">{{ episode.title }}</span>
    <span class="editorial-meta podcast-chart__series">{{ episode.series }}</span>
    <PodcastPlayButton class="podcast-chart__row-action" :status="status" :episode-title="episode.title"
                       :disabled="!episode.source" @toggle="$emit('toggle')"/>
  </li>
</template>
