<script setup lang="ts">
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import { computed, onMounted, watch } from 'vue'
import {usePodcastChartStore} from '@/stores/podcastChart'
import {usePlayerStore} from '@/stores/player'
import type { Episode, PlaybackStatus } from '@/types/content'
import PodcastCover from '@/components/atoms/PodcastCover.vue'
import PodcastPlayButton from '@/components/atoms/PodcastPlayButton.vue'
import PodcastChartRow from '@/components/molecules/PodcastChartRow.vue'
import PodcastTimeline from '@/components/atoms/PodcastTimeline.vue'

const props = withDefaults(defineProps<{ id: string; limit?: number }>(), {limit: 5})
const chart = usePodcastChartStore()
const player = usePlayerStore()
const items = computed(() => chart.chart?.items.slice(0, props.limit) ?? [])
const featured = computed(() => items.value[0])
const controlsActive = computed(() => featured.value != null && isCurrent(featured.value))
const featuredDuration = computed(() => featured.value ? (controlsActive.value ? player.duration : undefined) ?? durationFor(featured.value) : undefined)

function durationFor(episode: Episode) {
  return player.durations.get(episode.source) ?? chart.durations.get(episode.source)
}

watch(items, episodes => chart.loadDurations(episodes), { immediate: true })

function isCurrent(episode: Episode) {
  return player.track?.id === episode.id && player.track.source === episode.source
}

function statusFor(episode: Episode): PlaybackStatus {
  return isCurrent(episode) ? player.status : 'idle'
}

onMounted(() => {
  void chart.load()
})
</script>

<template>
  <section class="podcast-chart" :aria-labelledby="`${id}-heading`" :aria-busy="chart.loading">
    <AnchorHeading :id="`${id}-heading`" class="editorial-subsection__heading">Чарт выпусков</AnchorHeading>
    <template v-if="featured">
      <div class="podcast-chart__hero">
        <PodcastCover class="podcast-chart__cover" :src="featured.cover" eager/>
        <div class="podcast-chart__copy">
          <p class="editorial-meta">{{ featured.series }}</p>
          <h3>{{ featured.title }}</h3>
          <PodcastTimeline :key="featured.source" :duration="featuredDuration"
                           :position="controlsActive ? player.position : undefined"
                           :available="controlsActive && player.canSeek"
                           label="Позиция воспроизведения первого выпуска" @seek="player.seek"/>
          <PodcastPlayButton :status="statusFor(featured)" :episode-title="featured.title"
                             :disabled="!featured.source" @toggle="player.toggle(featured)"/>
        </div>
      </div>
      <ol class="podcast-chart__list" role="list">
        <PodcastChartRow v-for="(episode, index) in items" :key="episode.id" :episode="episode"
                         :position="index + 1" :duration="durationFor(episode)"
                         :status="statusFor(episode)" :current="isCurrent(episode)" @toggle="player.toggle(episode)"/>
      </ol>
      <p v-if="items.some(isCurrent) && player.status === 'error'" class="editorial-meta" role="status">
        Аудио недоступно. Попробуй ещё раз.
      </p>
    </template>
    <div v-else-if="chart.loading || !chart.chart && !chart.error" class="podcast-chart__skeleton" aria-hidden="true">
      <div class="podcast-chart__hero">
        <PodcastCover class="podcast-chart__cover" loading/>
        <div class="podcast-chart__copy">
          <p class="editorial-meta podcast-chart__skeleton-label"><span class="editorial-skeleton__line editorial-skeleton__line--short"/></p>
          <h3 class="podcast-chart__skeleton-label"><span class="editorial-skeleton__line"/></h3>
          <div class="podcast-chart__timeline-placeholder"/>
          <span class="editorial-skeleton__action podcast-chart__skeleton-play"/>
        </div>
      </div>
      <div class="podcast-chart__list">
        <div v-for="i in limit" :key="i" class="podcast-chart__row">
          <span class="editorial-skeleton__action podcast-chart__row-control"/>
          <PodcastCover loading/>
          <span class="podcast-chart__title podcast-chart__skeleton-label"><span class="editorial-skeleton__line"/></span>
          <span class="editorial-meta podcast-chart__series podcast-chart__skeleton-label"><span class="editorial-skeleton__line"/></span>
        </div>
      </div>
    </div>
    <p v-else-if="!chart.error" class="editorial-meta" role="status">Выпусков пока нет.</p>
    <div v-if="chart.error || chart.chart?.incomplete" class="editorial-status">
      <p role="status">{{ chart.error ? 'Не удалось загрузить выпуски.' : 'Часть серий сейчас недоступна.' }}</p>
      <button class="editorial-button" type="button" :disabled="chart.loading" @click="chart.load(true)">Повторить
        запрос
      </button>
    </div>
  </section>
</template>
