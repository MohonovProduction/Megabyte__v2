<script setup lang="ts">
import EditorialCover from '@/components/atoms/EditorialCover.vue'
import { topicLabels } from '@/stores/publications'
import type { Preview, Publication } from '@/types/content'

withDefaults(defineProps<{
  item: Preview & Partial<Publication>
  variant?: 'default' | 'featured' | 'compact' | 'text'
  headingLevel?: 'h1' | 'h2' | 'h3'
  headingId?: string
  showTopic?: boolean
  showDate?: boolean
  showExcerpt?: boolean
}>(), { variant: 'default', showTopic: true, showDate: true, showExcerpt: true })
</script>

<template>
  <RouterLink class="editorial-card tw:grid tw:gap-3 tw:min-w-0 tw:content-start" :class="variant !== 'default' && `editorial-card--${variant}`" :to="{ name: 'publication', params: { id: item.id } }">
    <EditorialCover v-if="variant !== 'text'" :article="variant === 'featured' ? 'featured' : 'card'" :src="item.cover || item.image" :eager="variant === 'featured' || variant === 'compact'">
      <span v-if="showTopic && item.topic" class="editorial-badge">{{ topicLabels[item.topic] }}</span>
    </EditorialCover>
    <div class="editorial-card__copy tw:grid tw:gap-2 tw:min-w-0">
      <component :is="headingLevel ?? (variant === 'featured' ? 'h2' : 'h3')" :id="headingId" class="editorial-card__title">{{ item.title }}</component>
      <p v-if="showExcerpt && item.excerpt">{{ item.excerpt }}</p>
      <span v-if="showDate && item.date" class="editorial-meta">{{ item.date }}</span>
    </div>
  </RouterLink>
</template>

<style scoped>
.editorial-card--featured { gap: var(--space-4); }
.editorial-card--featured .editorial-card__copy { gap: var(--space-4); }
.editorial-card--featured .editorial-card__copy p { margin: 0; font: var(--type-reader); }
.editorial-card--text .editorial-card__copy p { margin: 0; font: var(--type-body); }
</style>
