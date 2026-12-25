<script setup lang="ts">
import { computed } from 'vue'
export type IconSize = 'sm' | 'nav' | 'md' | 'search' | 'lg' | 'xl' | number
const props = withDefaults(defineProps<{ name: string; size?: IconSize; filled?: boolean }>(), { size: 'md', filled: false })
// Numeric sizes remain a documented escape hatch for exceptional geometry.
const iconSize = computed(() => typeof props.size === 'number' ? `${props.size}px` : `var(--icon-size-${props.size})`)
</script>

<template>
  <span class="material-symbols-rounded app-icon" :class="{ 'app-icon--filled': filled }" :style="{ fontSize: iconSize }" aria-hidden="true">{{ name }}</span>
</template>

<style scoped>
.app-icon { inline-size: 1em; block-size: 1em; overflow: hidden; white-space: nowrap; flex: none; }
</style>
