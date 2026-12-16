<script setup lang="ts">
import EditorialCover from '@/components/atoms/EditorialCover.vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import type { Episode } from '@/types/content'

defineProps<{ episode: Episode; status: 'idle' | 'loading' | 'playing' | 'error' }>()
defineEmits<{ toggle: [] }>()
</script>

<template>
  <article class="episode-card">
    <EditorialCover :src="episode.cover" />
    <div class="episode-card__copy">
      <span class="editorial-meta">{{ episode.series }}</span>
      <h3>{{ episode.title }}</h3>
      <p v-if="status === 'error'" class="editorial-meta" role="status">Аудио недоступно. Попробуйте ещё раз.</p>
    </div>
    <button
      class="episode-card__play"
      type="button"
      :aria-label="`${status === 'playing' ? 'Пауза' : status === 'loading' ? 'Отменить загрузку' : 'Слушать'}: ${episode.title}`"
      @click="$emit('toggle')"
    ><AppIcon :name="status === 'playing' ? 'pause' : status === 'loading' ? 'close' : 'play_arrow'" /></button>
  </article>
</template>
