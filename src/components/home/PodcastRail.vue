<script setup lang="ts">
import {useGridColumns} from '@/composables/useGridColumns'
import {onMounted, ref} from 'vue'
import {storeToRefs} from 'pinia'
import {fetchPodcastSeries} from '@/api/content'
import {fetchEpisodes} from '@/api/mocks/home'
import SeriesCard from '@/components/molecules/SeriesCard.vue'
import EpisodeCard from '@/components/molecules/EpisodeCard.vue'
import EditorialList from '@/components/molecules/EditorialList.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import {usePagedContent} from '@/composables/usePagedContent'
import {usePlayerStore} from '@/stores/player'

const player = usePlayerStore()
const showSeries = ref(false)
const {currentId, status} = storeToRefs(player)
const episodes = usePagedContent(fetchEpisodes, (item) => item.id)
const section = ref<HTMLElement>()
const seriesColumns = useGridColumns(section, () => '--archive-columns')
const series = usePagedContent((offset) => fetchPodcastSeries(offset, seriesColumns.value), (item) => item.id)
void episodes.loadMore()
onMounted(() => {
  void series.loadMore()
})
</script>

<template>
  <section ref="section" class="editorial-section" aria-labelledby="podcasts-title">
    <h2 id="podcasts-title" class="editorial-section__heading">Подкасты</h2>
    <div class="switches" role="group" aria-label="Подкасты">
      <button :aria-pressed="!showSeries" @click="showSeries = false">Свежие выпуски</button>
      <button :aria-pressed="showSeries" @click="showSeries = true">Серии</button>
    </div>
    <div v-show="!showSeries" class="editorial-subsection">
      <EditorialList id="episode-list" grid-class="editorial-grid--articles" variant="episode" :loading="episodes.loading.value" :placeholders="episodes.loading.value ? 3 : 0">
        <EpisodeCard v-for="episode in episodes.items.value" :key="episode.id" :episode="episode" :status="episode.id === currentId && episode.source === player.track?.source ? status : 'idle'" @toggle="player.toggle(episode)"/>
      </EditorialList>
      <ContentStatus :loading="episodes.loading.value" :error="episodes.error.value" :empty="!episodes.items.value.length" :more="episodes.nextOffset.value !== null" list-id="episode-list" @load="episodes.loadMore"/>
    </div>
    <div v-show="showSeries" class="editorial-subsection">
      <EditorialList id="series-list" grid-class="series-grid" :loading="series.loading.value" :placeholders="series.loading.value ? seriesColumns : 0">
        <SeriesCard v-for="item in series.items.value" :key="item.id" :item="item"/>
      </EditorialList>
      <ContentStatus :loading="series.loading.value" :error="series.error.value" :empty="!series.items.value.length" :more="series.nextOffset.value !== null" list-id="series-list" @load="series.loadMore"/>
    </div>
  </section>
</template>
