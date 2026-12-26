<script setup lang="ts">
import AppIcon, { type IconSize } from './AppIcon.vue'
import BaseButton from './BaseButton.vue'

withDefaults(defineProps<{ icon: string; label: string; variant?: 'secondary' | 'quiet' | 'primary'; size?: IconSize; filled?: boolean; disabled?: boolean; busy?: boolean }>(), { size: 'md', filled: false })
defineEmits<{ click: [event: MouseEvent] }>()
</script>

<template>
  <BaseButton class="icon-button tw:size-tap tw:flex-none" :variant="variant" :disabled="disabled" :busy="busy" :aria-label="label" @click="$emit('click', $event)"><AppIcon :name="icon" :size="size" :filled="filled" /></BaseButton>
</template>

<style scoped>
.icon-button.ds-button {
  padding: 0;
}
</style>
