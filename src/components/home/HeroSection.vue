<script setup lang='ts'>
import BaseButton from '@/components/atoms/BaseButton.vue'
import BrandLogo from '@/components/atoms/BrandLogo.vue'
import {computed, onMounted} from 'vue'
import {usePodcastChartStore} from '@/stores/podcastChart'
import {usePlayerStore} from '@/stores/player'
import PodcastCover from '@/components/atoms/PodcastCover.vue'
import PodcastPlayButton from '@/components/atoms/PodcastPlayButton.vue'
import PodcastTimeline from '@/components/atoms/PodcastTimeline.vue'
import {about} from '@/content/about'
import LatestPaper from './LatestPaper.vue'
import type {HomePaperSnapshot} from '@/composables/useHomePapers'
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


const sections = [
  ['feed-title', 'Статьи'],
  ['stories-title', 'Большие материалы'],
  ['print-title', 'На бумаге'],
  ['podcasts-title', 'Подкасты'],
]
const formats = [
  {type: 'newspaper', label: 'Газета «Мегабайт»'},
  {type: 'newton', label: 'Журнал NewTone'},
] as const
</script>

<template>
  <section class="editorial-section editorial-section--hero tw:grid tw:gap-content tw:min-w-0" aria-labelledby="featured-title">
    <header class="hero-intro">
      <h1 id="featured-title">
        <BrandLogo alt="Мегабайт"/>
      </h1>
      <p>{{ about.lead }}</p>
    </header>

    <div id="hero-articles" class="hero-block">
      <nav class="hero-nav" aria-label="На главной">
        <BaseButton v-for="[id, label] in sections" :key="id"
                    :to="{ name: 'home', hash: '#' + id }">{{ label }}
        </BaseButton>
      </nav>
      <div class="editorial-grid hero-cards tw:grid tw:grid-cols-archive tw:gap-y-8 tw:gap-x-column tw:items-start" :aria-busy="loading">
        <ArticleCard v-for="item in items.slice(0, 3)" :key="item.id" :item="item"/>
        <EditorialSkeleton v-for="index in loading ? 3 : 0" :key="'article-' + index" variant="article"/>
      </div>
      <ContentStatus v-if="!loading && !items.length" :loading="false" :error="error" empty @load="loadMore"/>
      <BaseButton to="/#feed-title">К статьям</BaseButton>
    </div>

    <div id="hero-stories" class="hero-block">
      <div class="editorial-grid hero-cards tw:grid tw:grid-cols-archive tw:gap-y-8 tw:gap-x-column tw:items-start" :aria-busy="stories.loading.value">
        <ArchiveCard v-for="item in stories.items.value" :key="item.href" :href="item.href" :title="item.title" :cover="item.image"/>
        <EditorialSkeleton v-for="index in stories.loading.value ? 3 : 0" :key="index" variant="article"/>
      </div>
      <BaseButton to="/#stories-title">К большим материалам</BaseButton>
    </div>

    <div id="hero-podcast" class="hero-block">
      <article v-if="episode" class="hero-episode motion-reveal">
        <PodcastCover :src="episode.cover"/>
        <div class="episode-copy">
          <RouterLink :to="{ name: 'podcast', params: { id: episode.seriesId } }" class="editorial-meta">
            {{ episode.series }}
          </RouterLink>
          <h2 class="editorial-card__title">{{ episode.title }}</h2>
          <p v-if="episode.description">{{ episode.description }}</p>
          <div class="episode-controls">
            <PodcastPlayButton :status="active ? player.status : 'idle'" :episode-title="episode.title"
                               @toggle="player.toggle(episode)"/>
            <PodcastTimeline :duration="(active && player.duration) || chart.durations.get(episode.source)"
                             :position="active ? player.position : 0" :available="Boolean(active && player.canSeek)"
                             @seek="player.seek"/>
          </div>
          <span v-if="active && player.status === 'error'" role="status" class="editorial-meta">Аудио недоступно. Попробуйте ещё раз.</span>
        </div>
      </article>
      <EditorialSkeleton v-else-if="chart.loading || (!chart.chart && !chart.error)" variant="episode"/>
      <ContentStatus v-else :loading="false" :error="chart.error" empty @load="chart.load(true)"/>
      <BaseButton to="/#podcasts-title">К подкастам</BaseButton>
    </div>

    <div id="hero-print" class="paper-pair">
      <div v-for="{ type, label } in formats" :key="type">
        <LatestPaper :type="type" :issue="papers[type].first" :label="label" :loading="papers[type].loading"
                     :error="papers[type].error" @retry="$emit('retryPaper', type)"/>
      </div>
    </div>
  </section>
</template>

<style scoped>
.editorial-section.editorial-section--hero {
  gap: var(--featured-block-gap);
  grid-template-columns: minmax(0, 1fr);
  padding-top: var(--section-gap);
}

.hero-intro {
  width: min(100%, 48% + var(--space-16));
  justify-self: center;
  text-align: center;
}

.hero-intro img {
  display: block;
  width: 100%;
}

.hero-intro p {
  margin: var(--space-3) auto 0;
  font: var(--type-body);
  text-wrap: balance;
}

.hero-block {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--heading-gap);
}

.hero-block > .ds-button {
  justify-self: center;
}

.hero-nav {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-3);
}

.hero-nav a {
  text-align: center;
}

.hero-cards {
  grid-template-columns: minmax(0, 1fr);
}

.hero-episode, .episode-copy, .episode-controls {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--column-gap);
  align-items: center;
}

.hero-episode > .podcast-cover {
  width: 50%;
  justify-self: center;
}

.episode-copy {
  gap: var(--space-3);
  overflow-wrap: anywhere;
}

.episode-copy p {
  margin: 0;
  font: var(--type-body);
}

.episode-controls {
  grid-template-columns: auto minmax(0, 1fr);
}

.paper-pair {
  --paper-cover-frame: var(--paired-cover-frame);
  text-align: center;
}

.paper-pair :deep(.editorial-cover img) {
  height: 100%;
}

@media (min-width: 768px) {
  .hero-nav {
    grid-template-columns: 1fr 1.65fr 1.2fr 1.2fr;
    gap: var(--column-gap);
  }

  .hero-cards {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .hero-episode {
    grid-template-columns: 1fr minmax(0, 3fr);
    gap: var(--heading-gap);
  }

  .hero-episode > .podcast-cover {
    width: 100%;
  }

  .paper-pair :deep(.editorial-card) {
    grid-template-columns: minmax(0, 1fr) 42%;
    align-items: center;
    gap: var(--column-gap);
  }

  .paper-pair > :first-child :deep(.editorial-cover) {
    order: 1;
  }

  .paper-pair > :last-child :deep(.editorial-card) {
    grid-template-columns: 42% minmax(0, 1fr);
  }

  .paper-pair :deep(.editorial-skeleton--paper) {
    width: 42%;
  }

  .paper-pair > :first-child :deep(.editorial-skeleton--paper) {
    margin-left: auto;
  }
}
</style>
