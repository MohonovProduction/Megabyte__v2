<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import PodcastTimeline from '@/components/atoms/PodcastTimeline.vue'
import LatestReleaseHero, { type ReleaseHeroStage } from '@/components/layout/LatestReleaseHero.vue'
import PodcastChartRow from '@/components/molecules/PodcastChartRow.vue'
import { usePlayerStore } from '@/stores/player'
import { usePodcastChartStore } from '@/stores/podcastChart'
import type { Episode } from '@/types/content'

defineProps<{ catalog?: boolean }>()
const chart = usePodcastChartStore()
const player = usePlayerStore()
const episodes = computed(() => chart.chart?.releases ?? [])
const selected = ref(0)
const episode = computed(() => episodes.value[selected.value])
const active = computed(() => episode.value && isCurrent(episode.value))
const stage = computed<ReleaseHeroStage>(() => episode.value ? 'ready' : chart.error ? 'error'
  : chart.loading || !chart.chart ? 'loading' : 'empty')
const action = computed(() => active.value && player.status === 'playing'
  ? { label: 'Пауза', icon: 'pause' }
  : active.value && player.status === 'loading' ? { label: 'Отменить загрузку', icon: 'close' }
    : { label: 'Слушать', icon: 'play_arrow' })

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
watch(episodes, items => chart.loadDurations(items), { immediate: true })
</script>

<template>
  <div class="episodes">
    <LatestReleaseHero id="latest-podcast" v-model:index="selected" format="podcast" label="Подкасты"
      :releases="episodes" :status="stage" :caption-below="catalog"
      catalog-label="К подкастам" :catalog-to="catalog ? undefined : { name: 'podcasts' }">
      <template v-if="catalog && episode" #subtitle>
        <RouterLink class="series-link" :to="{ name: 'podcast', params: { id: episode.seriesId } }">{{ episode.series }}</RouterLink>
      </template>
      <template #timeline>
        <PodcastTimeline :key="episode.source" class="timeline" :duration="active ? player.duration ?? duration(episode) : duration(episode)"
          :position="active ? player.position : 0" :available="active && player.canSeek" @seek="player.seek"/>
      </template>
      <template #action>
        <button type="button" class="editorial-button editorial-button--primary" @click="toggle(selected)">
          <AppIcon :name="action.icon" :size="20"/>{{ action.label }}
        </button>
      </template>
    </LatestReleaseHero>
    <div>
      <ol class="podcast-chart__list" role="list">
        <PodcastChartRow v-for="(item, index) in episodes" :key="item.id" :episode="item" :position="index + 1" :series-id="catalog ? item.seriesId : undefined"
          :duration="duration(item)" :current="selected === index" :status="isCurrent(item) ? player.status : 'idle'"
          @toggle="toggle(index)"/>
      </ol>
      <p v-if="player.status === 'error' && episodes.some(isCurrent)" role="status">Аудио недоступно. Попробуй ещё раз.</p>
      <div v-if="chart.error || chart.chart?.incomplete" class="editorial-status">
        <p v-if="chart.chart?.incomplete">Часть серий сейчас недоступна.</p>
        <button class="editorial-button" type="button" :disabled="chart.loading" @click="chart.load(true)">Повторить запрос</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.episodes {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--column-gap);
  align-items: center;
}
.series-link, .episodes :deep(a.podcast-chart__series) {
  position: relative;
  justify-self: start;
  transition: color var(--motion-feedback) var(--motion-easing);
}
.series-link:hover, .episodes :deep(a.podcast-chart__series:hover) {
  color: var(--color-accent);
  text-decoration: underline;
}
.timeline { width: min(100%, 24rem); }
.episodes :deep(.podcast-chart__row) {
  position: relative;
  grid-template-columns: var(--size-tap) var(--episode-cover) minmax(0, 1fr) auto;
  gap: var(--space-1) var(--space-2);
  padding-block: var(--space-4);
}
.episodes :deep(.podcast-chart__row-control),
.episodes :deep(.podcast-chart__row .podcast-cover),
.episodes :deep(.podcast-chart__duration) { grid-row: 1 / span 2; align-self: center; }
.episodes :deep(.podcast-chart__duration) { grid-column: 4; }
.episodes :deep(.podcast-chart__title) { grid-column: 3; align-self: end; }
.episodes :deep(.podcast-chart__series) { grid-area: 2 / 3; align-self: start; min-height: 0; }
.episodes :deep(.podcast-chart__row[aria-current]) { background: var(--color-cover-placeholder); }
.episodes :deep(.podcast-play-button)::after { content: ''; position: absolute; inset: 0; }
@media (min-width: 768px) {
  .episodes { grid-template-columns: repeat(var(--page-columns), minmax(0, 1fr)); }
  .episodes > * { grid-column: span 4; }
}
@media (min-width: 1200px) {
  .episodes > :first-child { grid-column: span 5; }
  .episodes > :last-child { grid-column: span 7; }
}
</style>
