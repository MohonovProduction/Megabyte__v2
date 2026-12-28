<script setup lang="ts">
import {useRoute} from 'vue-router'
import {updateMetadata} from '@/utils/pageMetadata'
import {computed, ref, toRef, watch} from 'vue'
import {useRouteResource} from '@/composables/useRouteResource'
import {fetchSeries} from '@/api/content'
import {usePlayerStore} from '@/stores/player'
import {usePodcastChartStore} from '@/stores/podcastChart'
import type {coverTokens} from '@/utils/articleAccent'
import {episodeCount} from '@/utils/editorialContent'
import type {Episode} from '@/types/content'
import AppIcon from '@/components/atoms/AppIcon.vue'
import BaseButton from '@/components/atoms/BaseButton.vue'
import PodcastPlayButton from '@/components/atoms/PodcastPlayButton.vue'
import SegmentedControl from '@/components/molecules/SegmentedControl.vue'
import PodcastCover from '@/components/atoms/PodcastCover.vue'
import EpisodeCard from '@/components/molecules/EpisodeCard.vue'
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import PageStatus from '@/components/molecules/PageStatus.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import EditorialSkeleton from '@/components/atoms/EditorialSkeleton.vue'

const props = defineProps<{ id: string }>()
const {data, status, load} = useRouteResource(toRef(props, 'id'), fetchSeries)
const route = useRoute()
const pagePath = route.path
watch(data, value => {
  if (value && route.path === pagePath) updateMetadata(pagePath, value)
}, {immediate: true})
const player = usePlayerStore()
const chart = usePodcastChartStore()
const accent = ref<ReturnType<typeof coverTokens>>()
watch(data, () => {
  accent.value = undefined
})
const oldestFirst = ref(false)
const episodes = computed(() => data.value?.episodes ?? [])
const ordered = computed(() => oldestFirst.value ? [...episodes.value].reverse() : episodes.value)
const latest = computed(() => episodes.value[0])
const order = computed({ get: () => oldestFirst.value ? 'oldest' : 'newest', set: (value: string) => { oldestFirst.value = value === 'oldest' } })

function isCurrent(item: Episode) {
  return player.track?.id === item.id && player.track.source === item.source
}

watch(episodes, items => chart.loadDurations(items), {immediate: true})
</script>

<template>
  <div class="editorial-home editorial-home--front series-page tw:grid tw:grid-cols-1 tw:page-container tw:mx-auto tw:pt-8 tw:pb-section tw:gap-section" :style="accent" :aria-busy="status === 'loading'">
    <div class="series-intro tw:grid tw:grid-cols-1 tw:gap-heading">
      <BaseButton class="series-back tw:justify-self-start tw:gap-2" :to="{ name: 'podcasts' }">
        <AppIcon name="chevron_left"/>
        Все подкасты
      </BaseButton>
      <header v-if="data || status === 'loading'" class="series-heading tw:grid tw:grid-cols-page tw:items-center tw:gap-y-6 tw:gap-x-column">
        <PodcastCover class="series-cover tw:justify-self-center" :src="data?.cover" :loading="!data" eager @accent="accent = $event"/>
        <div v-if="data" class="series-copy motion-reveal tw:grid tw:grid-cols-1 tw:justify-items-center tw:text-center tw:break-anywhere tw:gap-5 tw:content:justify-items-start tw:content:text-left tw:content:gap-6">
          <div>
            <h1>{{ data.title }}</h1>
            <span class="editorial-meta">{{ episodeCount(episodes.length) }}</span>
          </div>
          <p v-if="data.description">{{ data.description }}</p>
          <PodcastPlayButton v-if="latest?.source" presentation="text" idle-text="Слушать последний выпуск"
            :episode-title="latest.title" :status="isCurrent(latest) ? player.status : 'idle'" @toggle="player.toggle(latest, episodes)"/>
        </div>
        <div v-else class="editorial-skeleton__copy" aria-hidden="true">
          <span class="editorial-skeleton__line"/>
          <span class="editorial-skeleton__line editorial-skeleton__line--short"/>
        </div>
      </header>
      <PageStatus v-else-if="status === 'missing'" title="Серия не найдена" embedded back-to="/podcasts" back-label="Все подкасты"/>
      <ContentStatus v-else :loading="false" error :empty="false" @load="load"/>
    </div>

    <section v-if="data || status === 'loading'" class="editorial-section tw:grid tw:gap-content tw:min-w-0" aria-labelledby="episodes">
      <div class="section-bar">
        <AnchorHeading id="episodes" class="editorial-section__heading">Выпуски</AnchorHeading>
        <SegmentedControl v-if="episodes.length > 1" v-model="order" label="Сортировка выпусков"
          :options="[{value:'newest', label:'Сначала новые'}, {value:'oldest',label:'Сначала старые'}]"/>
      </div>
      <div v-if="!data" class="episode-list tw:grid tw:grid-cols-1 tw:gap-3" aria-hidden="true">
        <EditorialSkeleton v-for="i in 3" :key="i" variant="episode"/>
      </div>
      <p v-else-if="!episodes.length" class="editorial-meta" role="status">Выпусков пока нет.</p>
      <TransitionGroup v-else name="episode-order" tag="div" class="episode-list motion-reveal tw:grid tw:grid-cols-1 tw:gap-3">
        <EpisodeCard v-for="episode in ordered" :key="episode.id" :episode="episode" detail
                     :current="isCurrent(episode)" :status="isCurrent(episode) ? player.status : 'idle'"
                     :duration="player.durations.get(episode.source) ?? chart.durations.get(episode.source)"
                     @toggle="player.toggle(episode, episodes)"/>
      </TransitionGroup>
    </section>
  </div>
</template>

<style scoped>
.series-heading > * {
  grid-column: 1 / -1;
}

.series-cover {
  width: min(100%, var(--series-cover-max));
}

.series-copy h1 {
  margin: 0 0 var(--space-2);
  font: var(--type-display);
  text-wrap: balance;
}

.series-copy p {
  margin: 0;
  max-width: var(--reader-measure);
  font: var(--type-reader);
  text-align: left;
  white-space: pre-line;
}

@media (min-width: 768px) {
  .series-heading > :first-child {
    grid-column: span 3;
  }

  .series-heading > :last-child {
    grid-column: span 5;
  }

}

@media (min-width: 1200px) {
  .series-heading > :first-child {
    grid-column: span 4;
  }

  .series-heading > :last-child {
    grid-column: span 8;
  }

  .editorial-section {
    grid-template-columns: repeat(var(--page-columns), minmax(0, 1fr));
    column-gap: var(--column-gap);
  }

  .editorial-section > * {
    grid-column: 3 / span 8;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .episode-order-move {
    transition: transform var(--motion-spatial-panel) var(--motion-easing);
  }
}
</style>
