<script setup lang="ts">
import { onMounted, onScopeDispose, ref } from 'vue'
import ArchiveSection from '@/components/home/ArchiveSection.vue'
import PodcastChart from '@/components/home/PodcastChart.vue'
import SeriesCard from '@/components/molecules/SeriesCard.vue'
import { fetchPodcastSeries } from '@/api/content'

const seriesAnchor = ref<HTMLElement>()
const loadSeries = ref(false)
let observer: IntersectionObserver | undefined
onMounted(() => {
  if (!seriesAnchor.value || !('IntersectionObserver' in window)) {
    loadSeries.value = true
    return
  }
  observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      loadSeries.value = true
      observer?.disconnect()
    }
  }, { rootMargin: '120px 0px' })
  observer.observe(seriesAnchor.value)
})
onScopeDispose(() => observer?.disconnect())
</script>

<template>
  <div class="editorial-home">
    <h1 class="editorial-section__heading">Подкасты</h1>
    <PodcastChart id="podcasts-chart"/>
    <div ref="seriesAnchor" id="series" class="podcast-series-anchor">
      <ArchiveSection v-if="loadSeries" id="catalog" title="Серии" catalog :fetch-page="fetchPodcastSeries" :item-key="item => item.id">
        <template #default="{ item }"><SeriesCard :item="item"/></template>
      </ArchiveSection>
      <section v-else class="editorial-section" aria-labelledby="podcast-series-heading">
        <h2 id="podcast-series-heading" class="editorial-section__heading">Серии</h2>
        <button type="button" class="editorial-button" @click="loadSeries = true">Показать серии</button>
      </section>
    </div>
  </div>
</template>
