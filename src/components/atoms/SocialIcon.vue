<script setup lang="ts">
import { computed } from 'vue'
import { siTelegram, siVk, siYoutube } from 'simple-icons'

export type SocialNetwork = 'vk' | 'youtube' | 'telegram'
const props = defineProps<{ name: SocialNetwork; size?: number }>()
const icons = { vk: siVk, youtube: siYoutube, telegram: siTelegram }
const icon = computed(() => icons[props.name])
</script>

<template>
  <svg class="social-icon" :style="size === undefined ? undefined : { inlineSize: size + 'px', blockSize: size + 'px' }" viewBox="0 0 24 24" aria-hidden="true">
    <path :d="icon.path" fill="currentColor" />
  </svg>
</template>

<style scoped>
.social-icon { display: block; inline-size: var(--icon-size-nav); block-size: var(--icon-size-nav); flex: none; }
</style>
