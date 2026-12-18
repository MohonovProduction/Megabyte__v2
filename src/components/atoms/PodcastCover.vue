<script setup lang="ts">
import EditorialCover from './EditorialCover.vue'

defineProps<{ src?: string; eager?: boolean; loading?: boolean }>()
</script>

<template>
  <EditorialCover
    class="podcast-cover"
    :class="{ 'editorial-shimmer': loading }"
    :src="loading ? undefined : src"
    :eager="eager"
    :aria-hidden="loading || undefined"
  />
</template>

<style scoped>
.podcast-cover { aspect-ratio: var(--cover-square); }
</style>
