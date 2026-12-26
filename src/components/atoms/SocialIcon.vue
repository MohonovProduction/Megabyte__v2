<script setup lang="ts">
import AppIcon, { type IconSize } from './AppIcon.vue'

export type SocialNetwork = 'vk' | 'youtube' | 'telegram'
withDefaults(defineProps<{ name: SocialNetwork; size?: IconSize }>(), { size: 'nav' })

// Material Symbols has no brand-specific icons for these networks.
// Use semantic symbols; SocialLinks supplies the network's accessible name.
const icons: Record<SocialNetwork, string> = { vk: 'groups', youtube: 'play_circle', telegram: 'send' }
</script>

<template>
  <AppIcon :name="icons[name]" :size="size"/>
</template>
