<script setup lang="ts">
import {computed} from 'vue'
import IconButton from './IconButton.vue'
import BaseButton from './BaseButton.vue'
import AppIcon from './AppIcon.vue'
import ControlContent from './ControlContent.vue'
import {playbackAction} from '@/utils/playbackAction'
import type {PlaybackStatus} from '@/types/content'

const props = defineProps<{
  status: PlaybackStatus;
  episodeTitle: string;
  disabled?: boolean;
  variant?: 'plain';
  presentation?: 'text' | 'icon';
  idleText?: string
}>()
defineEmits<{ toggle: [] }>()

const action = computed(() => playbackAction(props.status, props.idleText))
// Keep the full accessible cancel action but use a compact visible loading
// label. Transient loading must not initiate an anticipatory resize.
const displayText = computed(() => props.status === 'loading' ? 'Отмена' : action.value.text)
const resizeKey = computed(() => ({ key: displayText.value, transient: props.status === 'loading' }))
</script>

<template>
  <BaseButton v-if="presentation === 'text'" variant="primary" :disabled="disabled"
              :aria-label="`${action.text}: ${episodeTitle}`" :content-resize-key="resizeKey" @click="$emit('toggle')">
    <ControlContent :state="displayText + action.icon">
      <AppIcon :name="action.icon"/>
      {{ displayText }}
    </ControlContent>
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
  color: var(--text-on-accent);
  --control-surface: var(--surface-accent);
}

.podcast-play-button.ds-button:hover:not(:disabled) {
  --control-surface: var(--surface-accent-hover);
}

.podcast-play-button.podcast-play-button--plain {
  color: var(--text-primary);
  --control-surface: transparent;
}

.podcast-play-button.podcast-play-button--plain:is(:hover, :focus-visible):not(:disabled) {
  color: var(--text-on-selected);
  --control-surface: var(--surface-selected);
}

.podcast-play-button:disabled {
  opacity: var(--opacity-disabled);
  cursor: default;
}
</style>
