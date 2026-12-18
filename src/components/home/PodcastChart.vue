<script setup lang="ts">
import {computed, onMounted} from 'vue'
import {usePodcastChartStore} from '@/stores/podcastChart'
import {usePlayerStore} from '@/stores/player'
import type { Episode, PlaybackStatus } from '@/types/content'
import PodcastCover from '@/components/atoms/PodcastCover.vue'
import PodcastPlayButton from '@/components/atoms/PodcastPlayButton.vue'
import PodcastChartRow from '@/components/molecules/PodcastChartRow.vue'
import { formatPodcastTime } from '@/utils/podcastTime'

const props = withDefaults(defineProps<{ id: string; limit?: number }>(), {limit: 5})
const chart = usePodcastChartStore()
const player = usePlayerStore()
const items = computed(() => chart.chart?.items.slice(0, props.limit) ?? [])
const featured = computed(() => items.value[0])
const controlsActive = computed(() => featured.value != null && isCurrent(featured.value))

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
    <h2 :id="`${id}-heading`" class="editorial-subsection__heading">Чарт выпусков</h2>
    <template v-if="featured">
      <div class="podcast-chart__hero">
        <PodcastCover class="podcast-chart__cover" :src="featured.cover" eager/>
        <div class="podcast-chart__copy">
          <p class="editorial-meta">{{ featured.series }}</p>
          <h3>{{ featured.title }}</h3>
          <div class="podcast-chart__timeline">
            <template v-if="controlsActive && player.duration">
              <span>{{ formatPodcastTime(player.position) }}</span>
              <input type="range" min="0" :max="player.duration" step="1" :value="player.position" aria-label="Позиция воспроизведения"
                     :aria-valuetext="formatPodcastTime(player.position)" @input="player.seek(Number(($event.target as HTMLInputElement).value))"/>
              <span>{{ formatPodcastTime(player.duration) }}</span>
            </template>
          </div>
          <PodcastPlayButton :status="statusFor(featured)" :episode-title="featured.title"
                             :disabled="!featured.source" @toggle="player.toggle(featured)"/>
        </div>
      </div>
      <ol class="podcast-chart__list" role="list">
        <PodcastChartRow v-for="(episode, index) in items" :key="episode.id" :episode="episode"
                         :position="index + 1" :duration="player.durations.get(episode.source)"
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
          <span class="editorial-skeleton__line"/>
          <span class="editorial-skeleton__line editorial-skeleton__line--short"/>
          <div class="podcast-chart__timeline"/>
          <span class="editorial-skeleton__action podcast-chart__skeleton-play"/>
        </div>
      </div>
      <div class="podcast-chart__list">
        <div v-for="i in limit" :key="i" class="podcast-chart__row">
          <span class="editorial-skeleton__action podcast-chart__row-control"/>
          <PodcastCover loading/>
          <span class="editorial-skeleton__line podcast-chart__title"/>
          <span class="editorial-skeleton__line podcast-chart__series"/>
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
