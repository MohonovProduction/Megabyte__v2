<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { usePodcastChartStore } from '@/stores/podcastChart'
import { usePlayerStore } from '@/stores/player'
import EpisodeCard from '@/components/molecules/EpisodeCard.vue'
import LatestPaper from './LatestPaper.vue'
import type { HomePaperSnapshot } from '@/composables/useHomePapers'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'
import {fetchStories} from '@/api/mocks/home'
import {fetchFeatured} from '@/api/content'
import EditorialSkeleton from '@/components/atoms/EditorialSkeleton.vue'
import ArticleCard from '@/components/molecules/ArticleCard.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import {usePagedContent} from '@/composables/usePagedContent'

defineProps<{ papers: Record<'newspaper' | 'newton', HomePaperSnapshot> }>()
defineEmits<{ retryPaper: [type: 'newspaper' | 'newton'] }>()

const chart = usePodcastChartStore()
const player = usePlayerStore()
const episode = computed(() => chart.chart?.latestPublished)
const active = computed(() => episode.value && player.track?.id === episode.value.id && player.track.source === episode.value.source)
onMounted(() => chart.load())

const {items, loading, error, loadMore} = usePagedContent(fetchFeatured, (item) => item.id)
const stories = usePagedContent(() => fetchStories(0, 3), item => item.href)
void stories.loadMore()
void loadMore()
</script>

<template>
  <section class="editorial-section editorial-section--hero" aria-labelledby="featured-title">
    <h1 id="featured-title" class="sr-only">Главное</h1>
    <div class="featured-grid" :aria-busy="loading">
      <ArticleCard v-if="items[0]" :item="items[0]" variant="featured"/>
      <EditorialSkeleton v-else-if="loading" variant="featured"/>
      <ContentStatus v-else :loading="false" :error="error" empty @load="loadMore"/>
      <div class="featured-grid__list">
        <EpisodeCard v-if="episode" class="motion-reveal" :episode="episode"
                     :status="active ? player.status : 'idle'" :current="active" @toggle="player.toggle(episode)"/>
        <EditorialSkeleton v-else-if="chart.loading || (!chart.chart && !chart.error)" variant="episode"/>
        <ArticleCard v-for="item in items.slice(1, 3)" :key="item.id" :item="item" variant="compact"/>
        <EditorialSkeleton v-for="index in loading ? 2 : 0" :key="index" variant="compact"/>
        <div class="paper-pair">
          <LatestPaper :issue="papers.newspaper.first" :loading="papers.newspaper.loading" :error="papers.newspaper.error" @retry="$emit('retryPaper', 'newspaper')"/>
          <LatestPaper :issue="papers.newton.first" :loading="papers.newton.loading" :error="papers.newton.error" @retry="$emit('retryPaper', 'newton')"/>
        </div>
      </div>
    </div>
    <div class="story-pair">
      <ArchiveCard v-for="item in stories.items.value" :key="item.href" :href="item.href" :title="item.title" :cover="item.image"/>
    </div>
  </section>
</template>
