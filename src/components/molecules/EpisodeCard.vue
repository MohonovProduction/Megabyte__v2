<script setup lang="ts">
import { formatEditorialDate } from '@/utils/editorialContent'
import EditorialCover from '@/components/atoms/EditorialCover.vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import type { Episode } from '@/types/content'

defineProps<{ detail?: boolean; episode: Episode & { description?: string }; status: 'idle' | 'loading' | 'playing' | 'error' }>()
defineEmits<{ toggle: [] }>()
</script>

<template>
  <article class="episode-card" :class="{ 'episode-detail': detail }">
    <EditorialCover v-if="!detail" :src="episode.cover" />
    <div class="episode-card__copy">
      <span class="editorial-meta">{{ detail ? formatEditorialDate(episode.date) : episode.series }}</span>
      <h3>{{ episode.title }}</h3>
      <p v-if="detail && episode.description">{{ episode.description }}</p>
      <p v-if="status === 'error' || !episode.source" class="editorial-meta" role="status">Аудио недоступно. Попробуйте ещё раз.</p>
    </div>
    <button
      class="episode-card__play"
      type="button" :disabled="!episode.source"
      :aria-label="`${status === 'playing' ? 'Пауза' : status === 'loading' ? 'Отменить загрузку' : 'Слушать'}: ${episode.title}`"
      @click="$emit('toggle')"
    ><AppIcon :name="status === 'playing' ? 'pause' : status === 'loading' ? 'close' : 'play_arrow'" /></button>
  </article>
</template>
