<script setup lang="ts">
import { inject, reactive, ref } from 'vue'
import BaseChip from '@/components/atoms/BaseChip.vue'
import BaseButton from '@/components/atoms/BaseButton.vue'
import PodcastCover from '@/components/atoms/PodcastCover.vue'
import PodcastPlayButton from '@/components/atoms/PodcastPlayButton.vue'
import PodcastTimeline from '@/components/atoms/PodcastTimeline.vue'
import EpisodeCard from '@/components/molecules/EpisodeCard.vue'
import SeriesCard from '@/components/molecules/SeriesCard.vue'
import PodcastChart from '@/components/home/PodcastChart.vue'
import PodcastPlayer from '@/components/layout/PodcastPlayer.vue'
import StateMatrix from './StateMatrix.vue'
import { demoEpisodes, demoSeries, episodeStates, podcastScenarios } from './podcastFixtures'
import { podcastDemoKey } from './podcastDemo'

defineProps<{ level: 'atoms' | 'molecules' | 'organisms' | 'layout' }>()
const demo = inject(podcastDemoKey)
if (!demo) throw new Error('Витрина подкастов: не подключены демонстрационные данные.')
const { player, scenario, select } = demo
type EpisodeState = typeof episodeStates[number]['id']
const timelinePosition = ref(195)
const cardStates = reactive<Partial<Record<EpisodeState, EpisodeState>>>({})

function toggleCard(initial: EpisodeState) {
  const state = cardStates[initial] ?? initial
  cardStates[initial] = state === 'playing' || state === 'loading' ? 'idle' : 'playing'
}
</script>

<template>
  <div v-if="level === 'atoms'" id="podcast-covers" tabindex="-1" class="podcast-example">
    <h3>PodcastCover · подкасты</h3>
    <p class="editorial-meta">Общий компонент для серии, списка и верхнего блока чарта: один кадр 1:1 при загрузке, с изображением и без него. Шкалу видно в примере <a href="#podcast-chart-demo">чарта</a>.</p>
    <div class="podcast-example__covers">
      <figure>
        <PodcastCover class="podcast-example__cover" :src="demoSeries.cover" eager/>
        <figcaption class="editorial-meta">Обложка загружена</figcaption>
      </figure>
      <figure>
        <PodcastCover class="podcast-example__cover"/>
        <figcaption class="editorial-meta">Нет изображения</figcaption>
      </figure>
      <figure>
        <PodcastCover class="podcast-example__cover" loading/>
        <figcaption class="editorial-meta">Загрузка</figcaption>
      </figure>
    </div>
    <StateMatrix id="podcast-button-states" title="PodcastPlayButton · управление выпуском" :states="episodeStates">
      <template #sample="{ state }">
        <PodcastPlayButton :status="cardStates[state.id] ?? state.id" :episode-title="demoEpisodes[0].title"
                           @toggle="toggleCard(state.id)"/>
        <PodcastPlayButton presentation="text" :status="cardStates[state.id] ?? state.id" :episode-title="demoEpisodes[0].title"
                           @toggle="toggleCard(state.id)"/>
      </template>
    </StateMatrix>
    <h3 id="podcast-timeline-demo" tabindex="-1">PodcastTimeline · шкала перемотки</h3>
    <p class="editorial-meta">Нажатие, перетаскивание и клавиши изменяют позицию, не запуская аудио.</p>
    <PodcastTimeline :duration="3827" :position="timelinePosition" @seek="timelinePosition = $event"/>
    <p class="editorial-meta">Длительность неизвестна</p>
    <PodcastTimeline/>
    <p class="editorial-meta">Восстановленная позиция, длительность ещё неизвестна</p>
    <PodcastTimeline :position="195" :available="false"/>
  </div>

  <div v-else-if="level === 'molecules'" id="podcast-cards" tabindex="-1" class="podcast-example">
    <StateMatrix id="podcast-episode-states" title="EpisodeCard · кнопка выпуска" :states="episodeStates">
      <template #sample="{ state }">
        <EpisodeCard :episode="demoEpisodes[0]" :status="cardStates[state.id] ?? state.id" @toggle="toggleCard(state.id)"/>
      </template>
    </StateMatrix>
    <h3>SeriesCard · карточка серии</h3>
    <div class="podcast-example__series" @click.capture.stop.prevent>
      <SeriesCard :item="demoSeries" tabindex="-1" aria-disabled="true"/>
    </div>
    <p class="editorial-meta">Переход к серии отключён. Наведение на обложку работает.</p>
  </div>

  <div v-else-if="level === 'organisms'" id="podcast-chart-demo" tabindex="-1" class="podcast-example">
    <h3>PodcastChart · список, шкала и управление</h3>
    <p class="editorial-meta">Первый выпуск остаётся в верхнем блоке при переключении строк. Шкала в нём относится только к первому выпуску и не показывает время другого. В строке слева номер и кнопка, справа известная длительность. На шкале слева текущее время, справа полное. Перемотка доступна с клавиатуры только для загруженного первого выпуска.</p>
    <div class="editorial-filters" role="group" aria-label="Сценарии чарта">
      <BaseChip v-for="entry in podcastScenarios" :key="entry.id" :label="entry.label"
                :active="scenario === entry.id" @select="select(entry.id)"/>
    </div>
    <PodcastChart id="showcase-podcast-chart" :limit="3"/>
  </div>

  <div v-else id="podcast-player-demo" tabindex="-1" class="podcast-example">
    <h3 tabindex="-1">PodcastPlayer · мини-плеер</h3>
    <p class="editorial-meta">Использует тот же демонстрационный трек, что и <a href="#podcast-chart-demo">чарт</a>. Здесь показана та же анимация появления, что и у плавающего плеера на сайте. Закрой и открой панель снова, чтобы проверить захлёст.</p>
    <div class="floating-panel-root podcast-example__reveal tw:overflow-clip">
      <PodcastPlayer inline managed/>
    </div>
    <BaseButton v-if="!player.track" class="tw:justify-self-start" @click="select('ready')">Открыть плеер</BaseButton>
  </div>
</template>

<style scoped>
.podcast-example {
  min-inline-size: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--section-content-gap);
  scroll-margin-block-start: var(--space-6);
}
.podcast-example :is(h3,p,figure) { margin: 0; }
.podcast-example a:not(.series-card) { text-decoration: underline; }
.podcast-example__covers { display: flex; flex-wrap: wrap; gap: var(--column-gap); }
.podcast-example__covers figure { display: grid; gap: var(--space-2); }
.podcast-example__cover { inline-size: var(--compact-cover); }
.podcast-example__series { max-inline-size: 16rem; }
.podcast-example__reveal { inline-size: min(100%, var(--player-width)); padding-block: var(--space-1); }
.podcast-example :deep(.state-matrix__examples) {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
}
.podcast-example :deep(.episode-card) { inline-size: 100%; padding: 0; }
</style>
