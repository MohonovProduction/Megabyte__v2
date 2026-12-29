<script setup lang="ts">
import PodcastCover from './PodcastCover.vue'

defineProps<{ variant?: 'featured' | 'compact' | 'paper' | 'episode' | 'article' | 'series'; alignedPaper?: boolean; hero?: 'landscape' | 'square' | 'text' | 'episode'; heroDate?: boolean }>()
</script>

<template>
  <div class="editorial-skeleton" :class="[variant && `editorial-skeleton--${variant}`, hero && `editorial-skeleton--hero-${hero}`]" aria-hidden="true">
    <template v-if="hero">
      <PodcastCover v-if="hero === 'square'" class="editorial-skeleton__cover" loading/>
      <div v-else-if="hero === 'landscape'" class="editorial-skeleton__cover"/>
      <div v-if="hero === 'episode'" class="editorial-skeleton__action"/>
      <div class="editorial-skeleton__copy">
        <span class="editorial-skeleton__line"/>
        <span v-if="hero === 'square' || hero === 'landscape'" class="editorial-skeleton__line"/>
        <span class="editorial-skeleton__line editorial-skeleton__line--short"/>
        <span v-if="heroDate" class="editorial-skeleton__line editorial-skeleton__line--short"/>
      </div>
    </template>
    <template v-else>
    <PodcastCover v-if="variant === 'series' || variant === 'episode'" class="editorial-skeleton__cover" loading/>
    <div v-else class="editorial-skeleton__cover"/>
    <div v-if="alignedPaper && variant === 'paper'" class="editorial-card__copy tw:grid tw:gap-1 tw:min-w-0">
      <h3 class="editorial-card__title tw:grid tw:items-center">
        <span class="editorial-skeleton__line"/>
      </h3>
      <span class="editorial-meta"><span class="editorial-skeleton__line editorial-skeleton__line--short"/></span>
    </div>
    <div v-else class="editorial-skeleton__copy">
      <span class="editorial-skeleton__line"/>
      <span class="editorial-skeleton__line editorial-skeleton__line--short"/>
      <span v-if="variant === 'article'" class="editorial-skeleton__line editorial-skeleton__line--short"/>
    </div>
    <div v-if="variant === 'episode'" class="editorial-skeleton__action"/>
    </template>
  </div>
</template>

<style scoped>
.editorial-skeleton--hero-landscape, .editorial-skeleton--hero-square { gap: var(--space-4); }
.editorial-skeleton--hero-square .editorial-skeleton__cover { aspect-ratio: var(--cover-square); }
.editorial-skeleton--hero-episode { grid-template-columns: var(--size-tap) minmax(0, 1fr); }
</style>
