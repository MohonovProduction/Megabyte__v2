<script setup lang="ts">
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import {useGridColumns} from '@/composables/useGridColumns'
import {onMounted, ref} from 'vue'
import {fetchPodcastSeries} from '@/api/content'
import SeriesCard from '@/components/molecules/SeriesCard.vue'
import PodcastChart from '@/components/home/PodcastChart.vue'
import EditorialList from '@/components/molecules/EditorialList.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import {usePagedContent} from '@/composables/usePagedContent'

const showSeries = ref(false)
const section = ref<HTMLElement>()
const seriesColumns = useGridColumns(section, () => '--archive-columns')
const series = usePagedContent((offset) => fetchPodcastSeries(offset, seriesColumns.value), (item) => item.id)
onMounted(() => {
  void series.loadMore()
})
</script>

<template>
  <section ref="section" class="editorial-section podcast-rail" aria-labelledby="podcasts-title">
    <div class="podcast-rail__header">
      <AnchorHeading id="podcasts-title" class="editorial-section__heading" in-gutter>Подкасты</AnchorHeading>
      <div class="switches podcast-rail__switches" role="group" aria-label="Подкасты">
        <button :aria-pressed="!showSeries" @click="showSeries = false">Свежие выпуски</button>
        <button :aria-pressed="showSeries" @click="showSeries = true">Серии</button>
      </div>
    </div>
    <PodcastChart v-show="!showSeries" id="home-podcast-chart" :limit="3"/>
    <div v-show="showSeries" class="editorial-subsection">
      <EditorialList id="series-list" grid-class="series-grid" variant="series" :loading="series.loading.value" :placeholders="series.loading.value && !series.items.value.length ? seriesColumns : 0">
        <SeriesCard v-for="item in series.items.value" :key="item.id" :item="item"/>
      </EditorialList>
      <ContentStatus :loading="series.loading.value" :error="series.error.value" :empty="!series.items.value.length" :more="series.nextOffset.value !== null" list-id="series-list" @load="series.loadMore"/>
    </div>
  </section>
</template>

<style scoped>
.podcast-rail {
  inline-size: min(100%, var(--reader-measure));
  margin-inline: auto;
  font: var(--type-reader);
}
.podcast-rail__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--column-gap);
}
.podcast-rail__header .editorial-section__heading { margin: 0; }
.podcast-rail__switches { max-inline-size: 100%; margin: 0; }
</style>
