<script setup lang="ts">
import {computed, onMounted, onBeforeUnmount, ref, watch} from 'vue'
import {useEventListener, useMediaQuery, useResizeObserver} from '@vueuse/core'
import {sectionWideQuery} from '@/utils/breakpoints'
import {publishedReleases} from '@/utils/latestRelease'
import {fetchTopicArticles} from '@/api/articles'
import {stories} from '@/api/mocks/home'
import type {Episode, Story} from '@/types/content'
import {usePagedContent} from '@/composables/usePagedContent'
import {usePodcastChartStore} from '@/stores/podcastChart'
import {usePlayerStore} from '@/stores/player'
import BaseChip from '@/components/atoms/BaseChip.vue'
import ArticleCard from '@/components/molecules/ArticleCard.vue'
import EditorialSkeleton from '@/components/atoms/EditorialSkeleton.vue'
import MotionSwap from '@/components/atoms/MotionSwap.vue'
import PodcastPlayButton from '@/components/atoms/PodcastPlayButton.vue'
import PodcastCover from '@/components/atoms/PodcastCover.vue'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'
import EpisodeCard from '@/components/molecules/EpisodeCard.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'

const props = defineProps<{ storyItems?: readonly Story[] }>()
const wide = useMediaQuery(sectionWideQuery)
const articleLimit = computed(() => wide.value ? 6 : 4)
const storyEpisodeLimit = computed(() => wide.value ? 7 : 4)
const storyItems = computed(() => {
  const seen = new Set<string>()
  return (props.storyItems ?? stories).filter(story => {
    if (!story.title.trim() || !story.href || seen.has(story.href)) return false
    seen.add(story.href)
    return true
  }).slice(0, storyEpisodeLimit.value)
})
const tabs = {articles: 'Статьи', stories: 'Большие истории', podcasts: 'Подкасты'}
const selected = ref<keyof typeof tabs>('articles')
const {items, loading, error, loadMore, cancel} = usePagedContent(
    (offset, signal) => fetchTopicArticles('all', offset, 6, signal), article => article.id,
)
// The catalog returns its latest page; preserve its editorial ordering for ties.
const articles = computed(() => items.value.filter(item => item.title && Number.isSafeInteger(item.id) && item.id > 0)
  .slice().sort((a, b) => (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0)).slice(0, articleLimit.value))
const chart = usePodcastChartStore()
const player = usePlayerStore()
// The carousel still owns its five releases. The hero uses the already
// fetched published episodes, including the three additional desktop entries.
const episodes = computed(() => publishedReleases(chart.chart?.items ?? []).slice(0, storyEpisodeLimit.value))
const episode = computed(() => episodes.value[0])
const story = computed(() => storyItems.value[0])
const lead = computed(() => articles.value[0])
const active = (item: Episode) => player.track?.id === item.id && player.track.source === item.source
const busy = computed(() => selected.value === 'articles' ? loading.value && !lead.value :
  selected.value === 'podcasts' ? chart.loading && !episode.value : false)
const panelKey = computed(() => `${selected.value}:${busy.value ? 'loading' : 'settled'}`)
const heroRoot = ref<HTMLElement>()
const primaryPanel = ref<HTMLElement>()
const tabsPanel = ref<HTMLElement>()
const selection = ref<HTMLElement>()
let fitFrame = 0

// The featured panel has natural geometry, independent of the right list.
// Measure the actual row minimum at each line limit, then give spare space
// to the gaps. Never impose a fixed height or hide an entire material.
function fitDesktopList() {
  const list = selection.value
  const root = heroRoot.value
  const primary = primaryPanel.value
  const tabs = tabsPanel.value
  if (!list || !root || !primary || !tabs || list.inert || primary.inert) return
  if (!wide.value) {
    list.style.removeProperty('--hero-list-height')
    list.removeAttribute('data-description-lines')
    return
  }

  const gap = Number.parseFloat(getComputedStyle(root).rowGap) || 0
  const budget = Math.max(0, primary.offsetHeight - tabs.offsetHeight - gap)
  if (!budget || !list.children.length) {
    list.style.removeProperty('--hero-list-height')
    list.removeAttribute('data-description-lines')
    return
  }
  // These synchronous probes are completed before paint. The min-size is
  // restored only after the winning clamp has been selected.
  list.style.setProperty('--hero-list-height', '0px')
  for (const lines of [3, 2, 1]) {
    list.dataset.descriptionLines = String(lines)
    if (list.offsetHeight <= budget || lines === 1) break
  }
  list.style.setProperty('--hero-list-height', budget + 'px')
}

function scheduleFit() {
  if (fitFrame || !heroRoot.value) return
  fitFrame = requestAnimationFrame(() => {
    fitFrame = 0
    fitDesktopList()
  })
}

watch([panelKey, wide, articles, storyItems, episodes, () => player.status],
  fitDesktopList, {flush: 'post'})
useResizeObserver([primaryPanel, tabsPanel, selection], scheduleFit)
useEventListener('resize', scheduleFit, {passive: true})
onMounted(() => {
  chart.load()
  fitDesktopList()
  void document.fonts?.ready.then(scheduleFit)
})
onBeforeUnmount(() => {
  cancel()
  cancelAnimationFrame(fitFrame)
})
void loadMore()
</script>

<template>
  <section ref="heroRoot" class="split-hero tw:grid tw:grid-cols-page tw:gap-y-6 tw:gap-x-20 tw:items-start" aria-label="Последние материалы" :aria-busy="busy || undefined">
    <div ref="tabsPanel" class="hero-tabs editorial-filters" role="group" aria-label="Выбор материалов">
      <BaseChip v-for="(label, key) in tabs" :key="key" :label="label"
                :active="selected === key" @select="selected = key"/>
    </div>
    <MotionSwap class="hero-primary" :state="panelKey" aria-live="polite">
      <div :key="panelKey" ref="primaryPanel" class="hero-primary__panel tw:grid tw:min-w-0" :class="{'hero-primary__panel--podcast': selected === 'podcasts'}">
        <template v-if="selected === 'articles'">
          <ArticleCard v-if="lead" :item="lead" variant="featured" heading-level="h1" heading-id="featured-title"
                       :show-topic="false" :show-date="false"/>
          <EditorialSkeleton v-else-if="loading" hero="landscape"/>
          <ContentStatus v-else :loading="false" :error="error" empty @load="loadMore"/>
        </template>
        <template v-else-if="selected === 'stories'">
          <ArchiveCard v-if="story" variant="featured" heading-level="h1" heading-id="featured-story-title"
                       :title="story.title" :cover="story.image" :description="story.description" :href="story.href"/>
          <ContentStatus v-else :loading="false" :error="false" empty/>
        </template>
        <template v-else>
          <article v-if="episode" class="hero-podcast-feature editorial-card--featured tw:grid tw:min-w-0 tw:gap-4">
            <RouterLink class="editorial-card tw:min-w-0" :to="{ name: 'podcast', params: { id: episode.seriesId } }" :aria-label="episode.title">
              <PodcastCover :src="episode.cover" eager/>
            </RouterLink>
            <div class="hero-podcast-feature__title tw:grid tw:items-start tw:gap-3">
              <PodcastPlayButton :status="active(episode) ? player.status : 'idle'" :episode-title="episode.title"
                                 :disabled="!episode.source" @toggle="player.toggle(episode)"/>
              <RouterLink class="editorial-card tw:min-w-0" :to="{ name: 'podcast', params: { id: episode.seriesId } }">
                <h1 id="featured-podcast-title" class="editorial-card__title">{{ episode.title }}</h1>
              </RouterLink>
            </div>
            <p v-if="episode.description?.trim()">{{ episode.description.trim() }}</p>
            <span v-if="active(episode) && player.status === 'error'" class="editorial-meta" role="status">Аудио недоступно. Попробуйте ещё раз.</span>
          </article>
          <EditorialSkeleton v-else-if="chart.loading" hero="square"/>
          <ContentStatus v-else :loading="false" :error="chart.error" empty @load="chart.load(true)"/>
        </template>
      </div>
    </MotionSwap>
    <MotionSwap class="hero-side" :state="panelKey">
      <div :key="panelKey" ref="selection" class="selection tw:grid tw:grid-cols-1 tw:gap-6 tw:wide:gap-3">
        <template v-if="selected === 'articles'">
          <template v-if="loading && !lead">
            <EditorialSkeleton v-for="index in articleLimit - 1" :key="index" hero="text" hero-date/>
          </template>
          <ArticleCard v-for="article in articles.slice(1)" :key="article.id" :item="article"
                       variant="text" heading-level="h2" :show-topic="false"/>
        </template>
        <template v-else-if="selected === 'stories'">
          <ArchiveCard v-for="item in storyItems.slice(1)" :key="item.href" class="story" variant="text"
                       heading-level="h2" :title="item.title" :description="item.description" :href="item.href"/>
        </template>
        <template v-else>
          <template v-if="chart.loading && !episode">
            <EditorialSkeleton v-for="index in storyEpisodeLimit - 1" :key="index" hero="episode"/>
          </template>
          <EpisodeCard v-for="item in episodes.slice(1)" :key="item.id" hero :episode="item"
                       :status="active(item) ? player.status : 'idle'" :current="active(item)"
                       @toggle="player.toggle(item)"/>
        </template>
      </div>
    </MotionSwap>
  </section>
</template>

<style scoped>
.split-hero > * {
  grid-column: 1 / -1;
  min-width: 0;
  overflow-wrap: anywhere;
}
/* Vue can retain the previous keyed panel for a frame even when CSS motion
   is disabled. Never let a departing panel take a second grid row. */
.hero-primary__panel[inert], .selection[inert] {
  position: absolute;
  inset: 0 0 auto;
  pointer-events: none;
}
@media (prefers-reduced-motion: reduce) {
  .hero-primary__panel[inert], .selection[inert] { display: none; }
}
.hero-primary__panel > * { min-width: 0; }
.hero-primary__panel--podcast > * {
  inline-size: min(100%, var(--series-cover-max));
  justify-self: center;
}
.hero-podcast-feature__title { grid-template-columns: var(--size-tap) minmax(0, 1fr); }
.split-hero :deep(.editorial-card__title),
.split-hero :deep(.editorial-card p),
.hero-podcast-feature > p {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  overflow: hidden;
  -webkit-line-clamp: 2;
}
.hero-primary :deep(.editorial-card p), .hero-podcast-feature > p { -webkit-line-clamp: 3; }
.hero-primary :deep(.editorial-card--featured .editorial-card__title) { font: var(--type-display); }
.hero-side :deep(.editorial-card__title) { font: var(--type-card); }
.split-hero :deep(p) { margin: 0; font: var(--type-body); }
.hero-primary :deep(.editorial-card__copy p), .hero-podcast-feature > p { font: var(--type-reader); }

@media (min-width: 768px) {
  .split-hero { grid-template-rows: min-content 1fr; row-gap: var(--space-4); }
  .hero-primary { grid-column: 1 / span 4; grid-row: 1 / span 2; }
  .hero-tabs { grid-column: 5 / -1; grid-row: 1; }
  .hero-side { grid-column: 5 / -1; grid-row: 2; }
}

@media (min-width: 1200px) {
  .hero-primary { grid-column: 1 / span 7; }
  .hero-tabs, .hero-side { grid-column: 8 / -1; }
  .hero-primary__panel--podcast > * { inline-size: calc(100% / (var(--cover-landscape))); }
  /* More rows without reducing the cover or shrinking the tap targets.
     Compact text and tighter spacing use shared design-system roles. */
  .hero-side :deep(.editorial-card__title),
  .hero-side :deep(.editorial-skeleton__hero-title) { font: var(--type-compact); }
  .hero-side :deep(.editorial-card__copy),
  .hero-side :deep(.episode-card--hero .editorial-card),
  .hero-side :deep(.editorial-skeleton__hero-copy) { gap: var(--space-1); }
  .selection {
    --hero-list-height: 0px;
    --hero-description-lines: 1;
    min-block-size: var(--hero-list-height);
    grid-auto-rows: max-content;
    align-content: space-between;
  }
  .selection[data-description-lines="2"] { --hero-description-lines: 2; }
  .selection[data-description-lines="3"] { --hero-description-lines: 3; }
  .selection[data-description-lines="1"] { --hero-description-lines: 1; }
  .hero-side :deep(.editorial-card p) { -webkit-line-clamp: var(--hero-description-lines); }
  .hero-side :deep(.editorial-skeleton__hero-lead) {
    min-block-size: calc(var(--hero-description-lines) * 1lh);
  }
  .selection :deep(.editorial-skeleton__hero-lead > :nth-child(n+2)) { display: none; }
  .selection[data-description-lines="2"] :deep(.editorial-skeleton__hero-lead > :nth-child(2)),
  .selection[data-description-lines="3"] :deep(.editorial-skeleton__hero-lead > :nth-child(n+2)) { display: block; }
}

@media (min-width: 1200px) and (min-height: 900px) {
  .selection { gap: var(--space-4); }
  .hero-side :deep(.editorial-card__title),
  .hero-side :deep(.editorial-skeleton__hero-title) { font: var(--type-card); }
  .selection:not([data-description-lines]) { --hero-description-lines: 2; }
  .selection:not([data-description-lines]) :deep(.editorial-skeleton__hero-lead > :nth-child(2)) { display: block; }
}

/* Use the first-screen budget only for ordinary desktop windows. Low-height
   viewports/zoom keep natural flow; text and controls are never clipped by a
   fixed container. Cover size reserves the two title and three lead lines. */
@media (min-width: 1200px) and (min-height: 720px) {
  .split-hero {
    --hero-copy-reserve: calc(2 * var(--space-24));
    --hero-cover-height: max(var(--space-24), calc(100svh - var(--header-top) - var(--header-height) - var(--space-8) - var(--space-4) - var(--hero-copy-reserve)));
  }
  .hero-primary__panel > :is(.editorial-card--featured, .editorial-skeleton) {
    inline-size: min(100%, calc(var(--hero-cover-height) * var(--cover-landscape)));
    justify-self: center;
  }
  .hero-primary__panel--podcast > :is(.hero-podcast-feature, .editorial-skeleton) {
    inline-size: min(calc(100% / (var(--cover-landscape))), var(--hero-cover-height));
  }
}
</style>
