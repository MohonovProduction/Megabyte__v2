<script setup lang="ts">
import MotionSwap from '@/components/atoms/MotionSwap.vue'
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import {useGridColumns} from '@/composables/useGridColumns'
import {onMounted, ref} from 'vue'
import {fetchPodcastSeries} from '@/api/content'
import SeriesCard from '@/components/molecules/SeriesCard.vue'
import PodcastReleases from './PodcastReleases.vue'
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
  <section ref="section" class="editorial-section" aria-labelledby="podcasts-title">
    <div class="section-bar">
      <AnchorHeading id="podcasts-title" class="editorial-section__heading">Подкасты</AnchorHeading>
      <div class="switches" role="group" aria-label="Подкасты">
        <button :aria-pressed="!showSeries" @click="showSeries = false">Свежие выпуски</button>
        <button :aria-pressed="showSeries" @click="showSeries = true">Серии</button>
      </div>
    </div>
    <MotionSwap :state="showSeries">
      <PodcastReleases/>
      <template #alternate>
        <div class="editorial-subsection">
          <EditorialList id="series-list" grid-class="series-grid" variant="series" :loading="series.loading.value" :placeholders="series.loading.value && !series.items.value.length ? seriesColumns : 0">
            <SeriesCard v-for="item in series.items.value" :key="item.id" :item="item"/>
          </EditorialList>
          <ContentStatus :loading="series.loading.value" :error="series.error.value" :empty="!series.items.value.length" :more="series.nextOffset.value !== null" list-id="series-list" @load="series.loadMore"/>
        </div>
      </template>
    </MotionSwap>
  </section>
</template>
