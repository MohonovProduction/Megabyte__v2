<script setup lang="ts">
import { bindPrepositions } from '@/utils/editorialContent'
import EditorialCover from '@/components/atoms/EditorialCover.vue'
import { topicLabels } from '@/stores/publications'
import type { Preview, Publication } from '@/types/content'

defineProps<{ item: Preview & Partial<Publication>; variant?: 'featured' | 'compact' }>()
</script>

<template>
  <RouterLink class="editorial-card" :class="variant && `editorial-card--${variant}`" :to="{ name: 'publication', params: { id: item.id } }">
    <EditorialCover :src="item.cover || item.image" :eager="Boolean(variant)">
      <span v-if="item.topic" class="editorial-badge">{{ topicLabels[item.topic] }}</span>
    </EditorialCover>
    <div class="editorial-card__copy">
      <component :is="variant === 'featured' ? 'h2' : 'h3'" class="editorial-card__title">{{ bindPrepositions(item.title) }}</component>
      <p v-if="item.excerpt">{{ bindPrepositions(item.excerpt) }}</p>
      <span v-if="item.date" class="editorial-meta">{{ item.date }}</span>
    </div>
  </RouterLink>
</template>
