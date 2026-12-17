<script setup lang="ts">
import { usePlayerStore } from '@/stores/player'
import AppIcon from '@/components/atoms/AppIcon.vue'
const player = usePlayerStore()
</script>
<template>
  <aside v-if="player.track" class="mini-player" aria-label="Плеер">
    <button @click="player.toggle(player.track)" :aria-label="player.status === 'playing' ? 'Пауза' : player.status === 'loading' ? 'Отменить загрузку' : 'Воспроизвести'">
      <AppIcon :name="player.status === 'playing' ? 'pause' : 'play_arrow'" />
    </button>
    <div><strong>{{ player.track.title }}</strong>
      <span role="status">{{ player.status === 'error' ? 'Аудио недоступно' : player.status === 'loading' ? 'Загрузка…' : player.track.series }}</span>
    </div>
    <button aria-label="Закрыть плеер" @click="player.stop()"><AppIcon name="close"/></button>
  </aside>
</template>
