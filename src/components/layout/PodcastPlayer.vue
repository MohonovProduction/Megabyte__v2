<script setup lang="ts">
import { usePlayerStore } from '@/stores/player'
import IconButton from '@/components/atoms/IconButton.vue'
import PodcastPlayButton from '@/components/atoms/PodcastPlayButton.vue'

const player = usePlayerStore()
</script>

<template>
  <aside v-if="player.track" class="mini-player" aria-label="Плеер">
    <PodcastPlayButton :status="player.status" :episode-title="player.track.title"
                       @toggle="player.track && player.toggle(player.track)"/>
    <div class="mini-player__copy">
      <strong class="mini-player__title">{{ player.track.title }}</strong>
      <span class="mini-player__meta" role="status">{{ player.status === 'error' ? 'Аудио недоступно' : player.status === 'loading' ? 'Загрузка…' : player.track.series }}</span>
    </div>
    <IconButton class="mini-player__close" icon="close" label="Закрыть плеер" @click="player.stop()"/>
  </aside>
</template>
