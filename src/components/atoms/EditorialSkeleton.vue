<script setup lang="ts">
import PodcastCover from './PodcastCover.vue'

defineProps<{ variant?: 'featured' | 'compact' | 'paper' | 'episode' | 'article' | 'series'; alignedPaper?: boolean }>()
</script>

<template>
  <div class="editorial-skeleton" :class="variant && `editorial-skeleton--${variant}`" aria-hidden="true">
    <PodcastCover v-if="variant === 'series' || variant === 'episode'" class="editorial-skeleton__cover" loading/>
    <div v-else class="editorial-skeleton__cover"/>
    <div v-if="alignedPaper && variant === 'paper'" class="editorial-card__copy tw:grid tw:gap-2 tw:min-w-0">
      <h3 class="editorial-card__title">
        <span class="editorial-skeleton__line"/><span class="editorial-skeleton__line editorial-skeleton__line--short"/>
      </h3>
      <span class="editorial-meta"><span class="editorial-skeleton__line editorial-skeleton__line--short"/></span>
    </div>
    <div v-else class="editorial-skeleton__copy">
      <span class="editorial-skeleton__line"/>
      <span class="editorial-skeleton__line editorial-skeleton__line--short"/>
      <span v-if="variant === 'article'" class="editorial-skeleton__line editorial-skeleton__line--short"/>
    </div>
    <div v-if="variant === 'episode'" class="editorial-skeleton__action"/>
  </div>
</template>
