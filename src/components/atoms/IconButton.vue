<script setup lang="ts">
import AppIcon from './AppIcon.vue'

withDefaults(defineProps<{ icon: string; label: string; size?: number; filled?: boolean }>(), { size: 20, filled: false })
defineEmits<{ click: [event: MouseEvent] }>()
</script>

<template>
  <button class="icon-button" type="button" :aria-label="label" @click="$emit('click', $event)"><AppIcon :name="icon" :size="size" :filled="filled" /></button>
</template>

<style scoped>
.icon-button {
  inline-size: var(--size-tap);
  block-size: var(--size-tap);
  padding: 0;
  flex: none;
}
</style>
