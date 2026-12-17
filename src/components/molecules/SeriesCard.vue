<script setup lang="ts">
import type { PodcastSeries } from '@/types/content'
import EditorialCover from '@/components/atoms/EditorialCover.vue'
defineProps<{ item: PodcastSeries }>()
function tilt(event: PointerEvent) {
  if (event.pointerType !== 'mouse') return
  const el = event.currentTarget as HTMLElement
  const box = el.getBoundingClientRect()
  el.style.setProperty('--pitch', String(.5 - (event.clientY - box.top) / box.height))
  el.style.setProperty('--yaw', String((event.clientX - box.left) / box.width - .5))
}
</script>
<template>
  <RouterLink class="editorial-card series-card" :to="{ name: 'podcast', params: { id: item.id } }">
    <div @pointermove="tilt"><EditorialCover :src="item.cover"/></div>
    <div class="editorial-card__copy">
      <h3 class="editorial-card__title">{{ item.title }}</h3>
      <p v-if="item.description">{{ item.description }}</p>
      <span class="editorial-meta" v-if="item.episodes_count != null">Выпусков — {{ item.episodes_count }}</span>
    </div>
  </RouterLink>
</template>
