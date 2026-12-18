<script setup lang="ts">
import { formatEditorialDate } from '@/utils/editorialContent'
import PodcastCover from '@/components/atoms/PodcastCover.vue'
import PodcastPlayButton from '@/components/atoms/PodcastPlayButton.vue'
import type { Episode, PlaybackStatus } from '@/types/content'

defineProps<{ detail?: boolean; episode: Episode & { description?: string }; status: PlaybackStatus }>()
defineEmits<{ toggle: [] }>()
</script>

<template>
  <article class="episode-card" :class="{ 'episode-detail': detail }">
    <PodcastCover v-if="!detail" :src="episode.cover" />
    <div class="episode-card__copy">
      <span class="editorial-meta">{{ detail ? formatEditorialDate(episode.date) : episode.series }}</span>
      <h3>{{ episode.title }}</h3>
      <p v-if="detail && episode.description">{{ episode.description }}</p>
      <p v-if="status === 'error' || !episode.source" class="editorial-meta" role="status">Аудио недоступно. Попробуйте ещё раз.</p>
    </div>
    <PodcastPlayButton :status="status" :episode-title="episode.title" :disabled="!episode.source"
                       @toggle="$emit('toggle')"/>
  </article>
</template>
