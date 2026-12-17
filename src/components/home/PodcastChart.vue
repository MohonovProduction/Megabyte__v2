<script setup lang="ts">
import {computed, onMounted} from 'vue'
import {usePodcastChartStore} from '@/stores/podcastChart'
import {usePlayerStore} from '@/stores/player'
import type {Episode} from '@/types/content'
import EditorialCover from '@/components/atoms/EditorialCover.vue'
import AppIcon from '@/components/atoms/AppIcon.vue'

const props = withDefaults(defineProps<{ id: string; limit?: number }>(), {limit: 5})
const chart = usePodcastChartStore()
const player = usePlayerStore()
const items = computed(() => chart.chart?.items.slice(0, props.limit) ?? [])
const selectedIndex = computed(() => {
  const i = items.value.findIndex(isCurrent)
  return Math.max(i, 0)
})
const selected = computed(() => items.value[selectedIndex.value])
const controlsActive = computed(() => selected.value != null && isCurrent(selected.value))
const playing = computed(() => controlsActive.value && player.status === 'playing')
const loading = computed(() => controlsActive.value && player.status === 'loading')

function isCurrent(episode: Episode) {
  return player.track?.id === episode.id && player.track.source === episode.source
}

function move(step: number) {
  const episode = items.value[selectedIndex.value + step]
  if (episode) void player.toggle(episode)
}

function clock(value: number) {
  const seconds = Math.floor(value)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

onMounted(() => {
  void chart.load()
})
</script>

<template>
  <section class="podcast-chart" :aria-labelledby="`${id}-heading`" :aria-busy="chart.loading">
    <h2 :id="`${id}-heading`" class="editorial-subsection__heading">Чарт выпусков</h2>
    <template v-if="selected">
      <div class="podcast-chart__hero">
        <div class="podcast-chart__copy">
          <p class="editorial-meta">{{ selected.series }}</p>
          <h3>{{ selected.title }}</h3>
          <p v-if="controlsActive && player.status === 'error'" class="editorial-meta" role="status">Аудио недоступно.
            Попробуй ещё раз.</p>
          <div v-if="controlsActive && player.duration" class="podcast-chart__timeline">
            <span>{{ clock(player.position) }}</span>
            <input type="range" min="0" :max="player.duration" step="1" :value="player.position" aria-label="Позиция воспроизведения"
                   :aria-valuetext="clock(player.position)" @input="player.seek(Number(($event.target as HTMLInputElement).value))"/>
            <span>{{ clock(player.duration) }}</span>
          </div>
          <div class="podcast-chart__controls">
            <button type="button" class="podcast-chart__skip" :disabled="selectedIndex === 0" aria-label="Предыдущий выпуск" @click="move(-1)">
              <AppIcon name="skip_previous"/>
            </button>
            <button type="button" class="episode-card__play" :aria-label="playing ? 'Пауза' : loading ? 'Отменить загрузку' : 'Воспроизвести выпуск'" @click="player.toggle(selected)">
              <AppIcon :name="playing ? 'pause' : loading ? 'close' : 'play_arrow'"/>
            </button>
            <button type="button" class="podcast-chart__skip" :disabled="selectedIndex === items.length - 1" aria-label="Следующий выпуск" @click="move(1)">
              <AppIcon name="skip_next"/>
            </button>
          </div>
        </div>
        <EditorialCover class="podcast-chart__cover" :src="selected.cover" eager/>
      </div>
      <ol class="podcast-chart__list">
        <li v-for="episode in items" :key="episode.id">
          <button type="button" class="podcast-chart__row" :aria-current="episode.id === selected.id ? 'true' : undefined"
                  :aria-label="`${isCurrent(episode) && player.status === 'playing' ? 'Пауза' : 'Слушать'}: ${episode.title}`" @click="player.toggle(episode)">
            <EditorialCover :src="episode.cover"/>
            <span class="podcast-chart__title">{{ episode.title }}</span>
            <span class="editorial-meta podcast-chart__series">{{ episode.series }}</span>
          </button>
        </li>
      </ol>
    </template>
    <div v-else-if="chart.loading || !chart.chart && !chart.error" class="podcast-chart__skeleton" aria-hidden="true">
      <div class="podcast-chart__hero">
        <div class="podcast-chart__copy">
          <span class="editorial-skeleton__line"/>
          <span class="editorial-skeleton__line editorial-skeleton__line--short"/>
          <span class="editorial-skeleton__action podcast-chart__skeleton-play"/>
        </div>
        <div class="podcast-chart__cover editorial-shimmer"/>
      </div>
      <div class="podcast-chart__list">
        <div v-for="i in limit" :key="i" class="podcast-chart__row">
          <div class="editorial-cover editorial-shimmer"/>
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
