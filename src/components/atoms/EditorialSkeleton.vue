<script setup lang="ts">
defineProps<{ variant?: 'featured' | 'compact' | 'paper' | 'episode' | 'article' }>()
</script>

<template>
  <div class="editorial-skeleton" :class="variant && `editorial-skeleton--${variant}`" aria-hidden="true">
    <div class="editorial-skeleton__cover" />
    <div class="editorial-skeleton__copy">
      <span class="editorial-skeleton__line" />
      <span class="editorial-skeleton__line editorial-skeleton__line--short" />
      <span v-if="variant === 'article'" class="editorial-skeleton__line editorial-skeleton__line--short" />
    </div>
    <div v-if="variant === 'episode'" class="editorial-skeleton__action" />
  </div>
</template>
