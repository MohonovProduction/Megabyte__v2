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
const action = computed(() => {
  const state = latest.value && isCurrent(latest.value) ? player.status : 'idle'
  if (state === 'playing') return {icon: 'pause', label: 'Пауза'}
  if (state === 'loading') return {icon: 'close', label: 'Отменить загрузку'}
  if (state === 'error') return {icon: 'play_arrow', label: 'Попробовать ещё раз'}
  return {icon: 'play_arrow', label: 'Слушать последний выпуск'}
})

function isCurrent(item: Episode) {
  return player.track?.id === item.id && player.track.source === item.source
}

watch(episodes, items => chart.loadDurations(items), {immediate: true})
</script>

<template>
  <div class="editorial-home editorial-home--front series-page" :style="accent" :aria-busy="status === 'loading'">
    <div class="series-intro">
      <RouterLink class="editorial-button series-back" :to="{ name: 'podcasts' }">
        <AppIcon name="chevron_left"/>
        Все подкасты
      </RouterLink>
      <header v-if="data || status === 'loading'" class="series-heading">
        <PodcastCover class="series-cover" :src="data?.cover" :loading="!data" eager @accent="accent = $event"/>
        <div v-if="data" class="series-copy motion-reveal">
          <div>
            <h1>{{ data.title }}</h1>
            <span class="editorial-meta">{{ episodeCount(episodes.length) }}</span>
          </div>
          <p v-if="data.description">{{ data.description }}</p>
          <button v-if="latest?.source" type="button" class="editorial-button editorial-button--primary"
                  @click="player.toggle(latest, episodes)">
            <AppIcon :name="action.icon"/>
            {{ action.label }}
          </button>
        </div>
        <div v-else class="editorial-skeleton__copy" aria-hidden="true">
          <span class="editorial-skeleton__line"/>
          <span class="editorial-skeleton__line editorial-skeleton__line--short"/>
        </div>
      </header>
      <PageStatus v-else-if="status === 'missing'" title="Серия не найдена" embedded back-to="/podcasts" back-label="Все подкасты"/>
      <ContentStatus v-else :loading="false" error :empty="false" @load="load"/>
    </div>

    <section v-if="data || status === 'loading'" class="editorial-section" aria-labelledby="episodes">
      <div class="section-bar">
        <AnchorHeading id="episodes" class="editorial-section__heading">Выпуски</AnchorHeading>
        <div v-if="episodes.length > 1" class="switches" role="group" aria-label="Сортировка выпусков">
          <button type="button" :aria-pressed="!oldestFirst" @click="oldestFirst = false">Сначала новые</button>
          <button type="button" :aria-pressed="oldestFirst" @click="oldestFirst = true">Сначала старые</button>
        </div>
      </div>
      <div v-if="!data" class="episode-list" aria-hidden="true">
        <EditorialSkeleton v-for="i in 3" :key="i" variant="episode"/>
      </div>
      <p v-else-if="!episodes.length" class="editorial-meta" role="status">Выпусков пока нет.</p>
      <TransitionGroup v-else name="episode-order" tag="div" class="episode-list motion-reveal">
        <EpisodeCard v-for="episode in ordered" :key="episode.id" :episode="episode" detail
                     :current="isCurrent(episode)" :status="isCurrent(episode) ? player.status : 'idle'"
                     :duration="player.durations.get(episode.source) ?? chart.durations.get(episode.source)"
                     @toggle="player.toggle(episode, episodes)"/>
      </TransitionGroup>
    </section>
  </div>
</template>

<style scoped>
.series-intro, .series-copy, .episode-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.series-intro {
  gap: var(--heading-gap);
}

.series-back {
  justify-self: start;
  gap: var(--space-2);
}

.series-heading {
  display: grid;
  grid-template-columns: repeat(var(--page-columns), minmax(0, 1fr));
  align-items: center;
  gap: var(--space-6) var(--column-gap);
}

.series-heading > * {
  grid-column: 1 / -1;
}

.series-cover {
  width: min(100%, var(--series-cover-max));
  justify-self: center;
}

.series-copy {
  justify-items: center;
  text-align: center;
  overflow-wrap: anywhere;
  gap: var(--space-5);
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

.episode-list {
  gap: var(--space-3);
}

@media (min-width: 768px) {
  .series-heading > :first-child {
    grid-column: span 3;
  }

  .series-heading > :last-child {
    grid-column: span 5;
  }

  .series-copy {
    justify-items: start;
    text-align: left;
    gap: var(--space-6);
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
    transition: transform var(--motion-panel) var(--motion-easing);
  }
}
</style>
