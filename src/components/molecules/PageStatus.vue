<script setup lang="ts">
defineProps<{ title: string; caption?: string; description?: string; backLabel?: string }>()
</script>

<template>
  <div class="editorial-home">
    <section class="editorial-section page-status" aria-labelledby="page-status-title">
      <p v-if="caption" class="editorial-meta">{{ caption }}</p>
      <h1 id="page-status-title">{{ title }}</h1>
      <p v-if="description">{{ description }}</p>
      <RouterLink class="editorial-button" to="/">{{ backLabel ?? 'На главную' }}</RouterLink>
    </section>
  </div>
</template>

<style scoped>
.page-status {
  min-block-size: var(--reader-min-height);
  align-content: center;
  justify-items: start;
}
.page-status h1 { margin: 0; font: var(--type-display); }
.page-status p { margin: 0; max-inline-size: var(--reader-measure); }
</style>
