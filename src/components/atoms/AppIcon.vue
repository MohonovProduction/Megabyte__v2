<script setup lang="ts">
import {computed} from 'vue'

export type IconSize = 'sm' | 'nav' | 'md' | 'search' | 'lg' | 'xl' | number
const props = withDefaults(defineProps<{ name: string; size?: IconSize; filled?: boolean }>(), {
  size: 'md',
  filled: false
})
// Numeric sizes remain a documented escape hatch for exceptional geometry.
const sizes = {
  sm: 'var(--icon-size-sm)', nav: 'var(--icon-size-nav)', md: 'var(--icon-size-md)',
  search: 'var(--icon-size-search)', lg: 'var(--icon-size-lg)', xl: 'var(--icon-size-xl)',
}
const iconSize = computed(() => typeof props.size === 'number' ? `${props.size}px` : sizes[props.size])
// The bundled variable font intentionally contains a small, licensed subset.
// These five additional controls use local rounded vector paths instead of
// fetching a second font or displaying an unresolved ligature.
const outlinePaths: Record<string, string> = {
  calendar_month: 'M6 3v4m12-4v4M4 10h16M6 5h12a2 2 0 0 1 2 2v13H4V7a2 2 0 0 1 2-2zM8 14h2m4 0h2m-8 3h2m4 0h2',
  sort: 'M4 7h16M4 12h11M4 17h6',
  tag: 'M10 4 7 20M17 4l-3 16M5 9h15M4 15h15',
  tune: 'M4 6h7m4 0h5M4 12h3m4 0h9M4 18h10m4 0h2M11 4v4M7 10v4M14 16v4',
}
const path = computed(() => outlinePaths[props.name])
</script>

<template>
  <svg v-if="path || name === 'skip_next'" class="app-icon app-icon--vector tw:inline-block tw:overflow-hidden tw:whitespace-nowrap tw:flex-none" :style="{ fontSize: iconSize }" viewBox="0 0 24 24" aria-hidden="true">
    <path v-if="path" :d="path" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <path v-else d="M6 5.5a1 1 0 0 1 1.6-.8l10 6.5a1 1 0 0 1 0 1.6l-10 6.5A1 1 0 0 1 6 18.5zM19 5h2v14h-2z" fill="currentColor"/>
  </svg>
  <span v-else class="material-symbols-rounded app-icon tw:overflow-hidden tw:whitespace-nowrap tw:flex-none" :class="{ 'app-icon--filled': filled }" :style="{ fontSize: iconSize }" aria-hidden="true">{{
      name
    }}</span>
</template>

<style scoped>
.app-icon {
  inline-size: 1em;
  block-size: 1em;
}
</style>
