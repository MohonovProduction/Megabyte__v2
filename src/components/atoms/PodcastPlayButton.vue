<script setup lang="ts">
import { computed } from 'vue'
import IconButton from './IconButton.vue'
import type { PlaybackStatus } from '@/types/content'

const props = defineProps<{ status: PlaybackStatus; episodeTitle: string; disabled?: boolean; variant?: 'plain' }>()
defineEmits<{ toggle: [] }>()

const actions = {
  idle: { icon: 'play_arrow', label: 'Воспроизвести' },
  loading: { icon: 'close', label: 'Отменить загрузку' },
  playing: { icon: 'pause', label: 'Пауза' },
  error: { icon: 'play_arrow', label: 'Повторить воспроизведение' },
} satisfies Record<PlaybackStatus, { icon: string; label: string }>
const action = computed(() => actions[props.status])
</script>

<template>
  <IconButton
    class="podcast-play-button"
    :class="{ 'podcast-play-button--plain': variant === 'plain' }"
    :icon="action.icon"
    :label="`${action.label}: ${episodeTitle}`"
    :disabled="disabled"
    @click="$emit('toggle')"
  />
</template>

<style scoped>
.podcast-play-button {
  display: grid;
  place-items: center;
  inline-size: var(--size-tap);
  block-size: var(--size-tap);
  flex: none;
  padding: 0;
  border: 0;
  border-radius: var(--radius-pill);
  color: var(--color-surface);
  background: var(--color-accent);
  cursor: pointer;
}
.podcast-play-button:hover:not(:disabled) { background: var(--color-accent-hover); }
.podcast-play-button.podcast-play-button--plain { color: var(--color-ink); background: transparent; }
.podcast-play-button.podcast-play-button--plain:is(:hover, :focus-visible):not(:disabled) {
  color: var(--color-surface);
  background: var(--color-ink);
}
.podcast-play-button:disabled { opacity: var(--opacity-disabled); cursor: default; }
</style>
