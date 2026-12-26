<script setup lang="ts">
import SegmentedControl from '@/components/molecules/SegmentedControl.vue'
import MotionSwap from '@/components/atoms/MotionSwap.vue'
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import {useGridColumns} from '@/composables/useGridColumns'
import {computed, onMounted, ref, watch} from 'vue'
import {fetchPodcastSeries} from '@/api/content'
import SeriesCard from '@/components/molecules/SeriesCard.vue'
import PodcastReleases from './PodcastReleases.vue'
import EditorialList from '@/components/molecules/EditorialList.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import {usePagedContent} from '@/composables/usePagedContent'

const showSeries = ref(false)
const section = ref<HTMLElement>()
const seriesColumns = useGridColumns(section, () => '--archive-columns')
const pageSize = computed(() => seriesColumns.value * 2)
const pages = ref(1)
const targetCount = computed(() => pageSize.value * pages.value)
const series = usePagedContent(
    (offset) => fetchPodcastSeries(offset, Math.max(1, targetCount.value - offset)),
    (item) => item.id,
)
const visibleItems = computed(() => series.items.value.slice(0, targetCount.value))
const hasMore = computed(() => visibleItems.value.length < series.items.value.length || series.nextOffset.value !== null)
const needsItems = computed(() => series.items.value.length < targetCount.value &&
    series.nextOffset.value !== null && !series.loading.value && !series.error.value)

// Reuse already fetched items when the grid shrinks, and fill the new rows from
// the next offset when it grows. Never reload the first page on resize.
onMounted(() => {
  void series.loadMore()
})
watch(needsItems, needed => {
  if (needed) void series.loadMore()
})

function showMore() {
  if (series.error.value) {
    void series.loadMore()
    return
  }
  pages.value++
}
</script>

<template>
  <section ref="section" class="editorial-section tw:grid tw:gap-content tw:min-w-0" aria-labelledby="podcasts-title">
    <div class="section-bar">
      <AnchorHeading id="podcasts-title" class="editorial-section__heading">Подкасты</AnchorHeading>
      <SegmentedControl v-model="showSeries" label="Подкасты" :options="[{value:false,label:'Свежие выпуски'}, {value:true,label:'Серии'}]"/>
    </div>
    <MotionSwap :state="showSeries">
      <PodcastReleases/>
      <template #alternate>
        <div class="editorial-subsection tw:grid tw:gap-3">
          <EditorialList id="series-list" grid-class="series-grid" variant="series" :loading="series.loading.value" :placeholders="series.loading.value && !series.items.value.length ? pageSize : 0">
            <SeriesCard v-for="item in visibleItems" :key="item.id" :item="item"/>
          </EditorialList>
          <ContentStatus :loading="series.loading.value" :error="series.error.value" :empty="!series.items.value.length" :more="hasMore" list-id="series-list" @load="showMore"/>
        </div>
      </template>
    </MotionSwap>
  </section>
</template>
