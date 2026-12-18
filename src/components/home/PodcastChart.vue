<script setup lang="ts">
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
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
const list = ref<HTMLOListElement>()
const total = computed(() => chart.chart?.items.length ?? 0)
const visibleLimit = computed(() => Math.max(props.limit, chart.visibleLimits.get(props.id) ?? 0))
const items = computed(() => chart.chart?.items.slice(0, visibleLimit.value) ?? [])
const announcement = ref('')
async function showMore(event: MouseEvent) {
  const count = items.value.length
  if (count >= total.value) return
  const keepFocus = event.detail === 0 || document.activeElement === event.currentTarget
  chart.visibleLimits.set(props.id, Math.min(total.value, count + 3))
  announcement.value = `Показано ${items.value.length} из ${total.value}`
  if (keepFocus) {
    await nextTick()
    list.value?.children[count]?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })
  }
}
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
      <ol :id="`${id}-episodes`" ref="list" class="podcast-chart__list" role="list">
        <PodcastChartRow v-for="(episode, index) in items" :key="episode.id" :episode="episode"
                         :position="index + 1" :duration="durationFor(episode)"
                         :status="statusFor(episode)" :current="isCurrent(episode)" @toggle="player.toggle(episode)"/>
      </ol>
      <div v-if="items.length < total" class="podcast-chart__more">
        <button type="button" class="editorial-button" :aria-controls="`${id}-episodes`" @click="showMore">Загрузить ещё</button>
      </div>
      <span class="sr-only" role="status">{{ announcement }}</span>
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

<style scoped>
.podcast-chart__more { display: grid; justify-items: start; overflow-anchor: none; }
</style>
