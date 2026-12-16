<script setup lang="ts">
import { useGridColumns } from '@/composables/useGridColumns'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { fetchPodcastSeries } from '@/api/content'
import { fetchEpisodes } from '@/api/mocks/home'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'
import EpisodeCard from '@/components/molecules/EpisodeCard.vue'
import EditorialList from '@/components/molecules/EditorialList.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import { usePagedContent } from '@/composables/usePagedContent'
import { usePlayerStore } from '@/stores/player'

const player = usePlayerStore()
const audio = ref<HTMLAudioElement>()
const { currentId, status } = storeToRefs(player)
const episodes = usePagedContent(fetchEpisodes, (item) => item.id)
const section = ref<HTMLElement>()
const seriesColumns = useGridColumns(section, () => '--archive-columns')
const series = usePagedContent((offset) => fetchPodcastSeries(offset, seriesColumns.value), (item) => item.id)
void episodes.loadMore()
onMounted(() => { void series.loadMore() })
onBeforeUnmount(() => { if (audio.value) player.stop(audio.value) })
</script>

<template>
  <section ref="section" class="editorial-section" aria-labelledby="podcasts-title">
    <audio ref="audio" preload="none" @ended="player.ended" @error="player.playbackError" />
    <h2 id="podcasts-title" class="editorial-section__heading">Подкасты</h2>
    <div class="editorial-subsection">
      <h3 class="editorial-subsection__heading">Свежие выпуски</h3>
      <EditorialList id="episode-list" grid-class="editorial-grid--articles" variant="episode" :loading="episodes.loading.value" :placeholders="episodes.loading.value ? 3 : 0">
        <EpisodeCard v-for="episode in episodes.items.value" :key="episode.id" :episode="episode" :status="episode.id === currentId ? status : 'idle'" @toggle="audio && player.toggle(episode, audio)" />
      </EditorialList>
      <ContentStatus :loading="episodes.loading.value" :error="episodes.error.value" :empty="!episodes.items.value.length" :more="episodes.nextOffset.value !== null" list-id="episode-list" @load="episodes.loadMore" />
    </div>
    <div class="editorial-subsection">
      <h3 class="editorial-subsection__heading">Серии</h3>
      <EditorialList id="series-list" grid-class="" :loading="series.loading.value" :placeholders="series.loading.value ? seriesColumns : 0">
        <ArchiveCard v-for="item in series.items.value" :key="item.id" :title="item.title" :cover="item.cover" :to="{ name: 'podcast', params: { id: item.id } }" />
      </EditorialList>
      <ContentStatus :loading="series.loading.value" :error="series.error.value" :empty="!series.items.value.length" :more="series.nextOffset.value !== null" list-id="series-list" @load="series.loadMore" />
    </div>
  </section>
</template>
