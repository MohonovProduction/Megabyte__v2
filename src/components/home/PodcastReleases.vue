<script setup lang="ts">
import {computed, onMounted, ref, watch} from 'vue'
import PodcastPlayButton from '@/components/atoms/PodcastPlayButton.vue'
import BaseButton from '@/components/atoms/BaseButton.vue'
import PodcastTimeline from '@/components/atoms/PodcastTimeline.vue'
import LatestReleaseHero, {type ReleaseHeroStage} from '@/components/layout/LatestReleaseHero.vue'
import PodcastChartRow from '@/components/molecules/PodcastChartRow.vue'
import {usePlayerStore} from '@/stores/player'
import {usePodcastChartStore} from '@/stores/podcastChart'
import type {Episode} from '@/types/content'

defineProps<{ catalog?: boolean }>()
const chart = usePodcastChartStore()
const player = usePlayerStore()
const episodes = computed(() => chart.chart?.releases ?? [])
const selected = ref(0)
const episode = computed(() => episodes.value[selected.value])
const active = computed(() => episode.value && isCurrent(episode.value))
const stage = computed<ReleaseHeroStage>(() => episode.value ? 'ready' : chart.error ? 'error'
    : chart.loading || !chart.chart ? 'loading' : 'empty')

function isCurrent(item: Episode) {
  return player.track?.id === item.id && player.track.source === item.source
}

function duration(item: Episode) {
  return player.durations.get(item.source) ?? chart.durations.get(item.source)
}

function toggle(index: number) {
  selected.value = index
  player.toggle(episodes.value[index])
}

onMounted(() => chart.load())
watch(episodes, items => chart.loadDurations(items), {immediate: true})
</script>

<template>
  <div class="episodes tw:grid tw:grid-cols-1 tw:content:grid-cols-page tw:gap-column tw:items-center">
    <LatestReleaseHero id="latest-podcast" v-model:index="selected" format="podcast" label="Подкасты"
                       :releases="episodes" :status="stage" :caption-below="catalog"
                       catalog-label="К подкастам" :catalog-to="catalog ? undefined : { name: 'podcasts' }">
      <template v-if="catalog && episode" #subtitle>
        <RouterLink class="series-link" :to="{ name: 'podcast', params: { id: episode.seriesId } }">{{
            episode.series
          }}
        </RouterLink>
      </template>
      <template #timeline>
        <PodcastTimeline :key="episode.source" class="timeline" :duration="active ? player.duration ?? duration(episode) : duration(episode)"
                         :position="active ? player.position : 0" :available="active && player.canSeek" @seek="player.seek"/>
      </template>
      <template #action>
        <PodcastPlayButton v-if="episode" presentation="text" :episode-title="episode.title"
                           :status="active ? player.status : 'idle'" :disabled="!episode.source" @toggle="toggle(selected)"/>
      </template>
    </LatestReleaseHero>
    <div>
      <ol class="podcast-chart__list" role="list">
        <PodcastChartRow layout="release" v-for="(item, index) in episodes" :key="item.id" :episode="item" :position="index + 1" :series-id="catalog ? item.seriesId : undefined"
                         :duration="duration(item)" :current="selected === index" :status="isCurrent(item) ? player.status : 'idle'"
                         @toggle="toggle(index)"/>
      </ol>
      <p v-if="player.status === 'error' && episodes.some(isCurrent)" role="status">Аудио недоступно. Попробуй ещё
        раз.</p>
      <div v-if="chart.error || chart.chart?.incomplete" class="editorial-status tw:flex tw:flex-wrap tw:items-center tw:gap-3">
        <p v-if="chart.chart?.incomplete">Часть серий сейчас недоступна.</p>
        <BaseButton :busy="chart.loading" @click="chart.load(true)">Повторить запрос</BaseButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.series-link {
  justify-self: start;
  transition: color var(--motion-ink) var(--motion-easing);
}

.series-link:is(:hover, :focus-visible) {
  color: var(--surface-accent);
  text-decoration: underline;
}

.timeline {
  width: min(100%, 24rem);
}

@media (min-width: 768px) {
  .episodes > * {
    grid-column: span 4;
  }
}

@media (min-width: 1200px) {
  .episodes > :first-child {
    grid-column: span 5;
  }

  .episodes > :last-child {
    grid-column: span 7;
  }
}
</style>
