<script setup lang="ts">
import { computed } from 'vue'
import IconButton from './IconButton.vue'
import BaseButton from './BaseButton.vue'
import AppIcon from './AppIcon.vue'
import { playbackAction } from '@/utils/playbackAction'
import type { PlaybackStatus } from '@/types/content'

const props = defineProps<{ status: PlaybackStatus; episodeTitle: string; disabled?: boolean; variant?: 'plain'; presentation?: 'text' | 'icon'; idleText?: string }>()
defineEmits<{ toggle: [] }>()

const action = computed(() => playbackAction(props.status, props.idleText))
</script>

<template>
  <BaseButton v-if="presentation === 'text'" variant="primary" :disabled="disabled"
    :aria-label="`${action.text}: ${episodeTitle}`" @click="$emit('toggle')">
    <AppIcon :name="action.icon"/>{{ action.text }}
  </BaseButton>
  <IconButton v-else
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
  color: var(--text-on-accent);
  background: var(--surface-accent);
  cursor: pointer;
}
.podcast-play-button.ds-button:hover:not(:disabled) { background: var(--surface-accent-hover); }
.podcast-play-button.podcast-play-button--plain { color: var(--text-primary); background: transparent; }
.podcast-play-button.podcast-play-button--plain:is(:hover, :focus-visible):not(:disabled) {
  color: var(--color-surface);
  background: var(--color-ink);
}
.podcast-play-button:disabled { opacity: var(--opacity-disabled); cursor: default; }
</style>
