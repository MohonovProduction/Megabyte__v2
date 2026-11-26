<script setup lang="ts">
import { computed } from 'vue'
import { siTelegram, siVk, siYoutube } from 'simple-icons'

export type SocialNetwork = 'vk' | 'youtube' | 'telegram'
const props = withDefaults(defineProps<{ name: SocialNetwork; size?: number }>(), { size: 18 })
const icons = { vk: siVk, youtube: siYoutube, telegram: siTelegram }
const icon = computed(() => icons[props.name])
</script>

<template>
  <svg class="social-icon" :width="size" :height="size" viewBox="0 0 24 24" aria-hidden="true">
    <path :d="icon.path" fill="currentColor" />
  </svg>
</template>
