<script setup lang="ts">
import { episodeCount } from '@/utils/editorialContent'
import type { PodcastSeries } from '@/types/content'
import PodcastCover from '@/components/atoms/PodcastCover.vue'
defineProps<{ item: PodcastSeries }>()
</script>
<template>
  <RouterLink class="editorial-card tw:grid tw:gap-3 tw:min-w-0 tw:content-start series-card" :to="{ name: 'podcast', params: { id: item.id } }">
    <PodcastCover :src="item.cover"/>
    <div class="editorial-card__copy tw:grid tw:gap-2 tw:min-w-0">
      <h3 class="editorial-card__title">{{ item.title }}</h3>
      <p v-if="item.description">{{ item.description }}</p>
      <span class="editorial-meta" v-if="item.episodes_count != null">{{ episodeCount(item.episodes_count) }}</span>
    </div>
  </RouterLink>
</template>
