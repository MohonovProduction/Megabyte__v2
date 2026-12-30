<script setup lang="ts">
import { onScopeDispose, reactive, ref } from 'vue'
import { MotionConfig, motion } from 'motion-v'
import PodcastPlayButton from '@/components/atoms/PodcastPlayButton.vue'
import type { PlaybackStatus } from '@/types/content'
import MotionSwap from '@/components/atoms/MotionSwap.vue'
import BaseButton from '@/components/atoms/BaseButton.vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import SegmentedControl from '@/components/molecules/SegmentedControl.vue'
import MotionControlPreview from './MotionControlPreview.vue'
import MotionSegmentPreview from './MotionSegmentPreview.vue'
import MotionSizePreview from './MotionSizePreview.vue'
import { useMotionPreferences } from '@/motion/preferences'
import { useMotionLabTokens } from './useMotionLabTokens'
import './motion-profiles.css'

const profiles = [
  { value: 'calm', label: 'Без захлёста' },
  { value: 'soft', label: 'Мягкий' },
  { value: 'lively', label: 'Выразительный' },
]
const controlProfile = ref('soft')
const segmentProfile = ref('soft')
const resizeProfile = ref('soft')
const controlScope = ref<HTMLElement>()
const segmentScope = ref<HTMLElement>()
const resizeScope = ref<HTMLElement>()
const { reduced, preciseHover } = useMotionPreferences()
const control = useMotionLabTokens(controlScope, controlProfile, reduced)
const segment = useMotionLabTokens(segmentScope, segmentProfile, reduced)
const resize = useMotionLabTokens(resizeScope, resizeProfile, reduced)
const clicks = ref(0)
const panel = ref(false)
const spatialState = ref('short')
const extraSpatialRows = ref(false)
const spatialOptions = [
  {value:'short',label:'Короткая'},
  {value:'medium',label:'Средняя'},
  {value:'long',label:'Развёрнутая'},
]
const playbackCases = reactive<{ label: string; delay: number; status: PlaybackStatus }[]>([
  { label: 'Быстрая загрузка', delay: 80, status: 'idle' },
  { label: 'Медленная загрузка', delay: 700, status: 'idle' },
])
const playbackTimers = new Map<number, ReturnType<typeof setTimeout>>()
function togglePlayback(index: number) {
  const example = playbackCases[index]!
  clearTimeout(playbackTimers.get(index))
  playbackTimers.delete(index)
  if (example.status === 'playing' || example.status === 'loading') {
    example.status = 'idle'
    return
  }
  example.status = 'loading'
  playbackTimers.set(index, setTimeout(() => {
    example.status = 'playing'
    playbackTimers.delete(index)
  }, example.delay))
}
onScopeDispose(() => playbackTimers.forEach(timer => clearTimeout(timer)))
</script>

<template>
  <MotionConfig reduced-motion="user">
    <div class="motion-lab tw:grid tw:gap-4">
      <p class="editorial-meta">Эксперимент, не production. Выбирай параметры независимо для каждой роли. Здесь нет Motion Studio: пружины работают непосредственно через Motion for Vue.</p>
      <p class="editorial-meta" role="status">Reduced motion: {{ reduced ? 'включён' : 'выключен' }} · {{ preciseHover ? 'Точный указатель' : 'Touch / без hover' }}</p>
      <section ref="controlScope" class="motion-lab__example" :data-motion-profile="controlProfile" aria-labelledby="motion-control-title">
        <h3 id="motion-control-title">01 · Кнопки: hover / press / release</h3>
        <p class="editorial-meta">Наведи, удерживай, отпусти или нажми с клавиатуры. Размер зоны нажатия не меняется.</p>
        <SegmentedControl v-model="controlProfile" label="Характер кнопок" :options="profiles"/>
        <div v-if="control" class="tw:flex tw:flex-wrap tw:items-center tw:gap-3">
          <MotionControlPreview :tokens="control" :reduced="reduced" :precise-hover="preciseHover" variant="primary" @click="clicks++">Открыть выпуск <AppIcon name="chevron_right"/></MotionControlPreview>
          <MotionControlPreview :tokens="control" :reduced="reduced" :precise-hover="preciseHover" @click="clicks++">К архиву</MotionControlPreview>
          <MotionControlPreview :tokens="control" :reduced="reduced" :precise-hover="preciseHover" size="icon" label="Добавить в закладки" @click="clicks++"><AppIcon name="bookmark"/></MotionControlPreview>
          <MotionControlPreview :tokens="control" :reduced="reduced" :precise-hover="preciseHover" disabled>Недоступна</MotionControlPreview>
          <MotionControlPreview :tokens="control" :reduced="reduced" :precise-hover="preciseHover" busy>Загрузка</MotionControlPreview>
        </div>
        <p v-if="control" class="editorial-meta">
          Hover ×{{ control.control.hoverScale }} · Press ×{{ control.control.pressScale }} ·
          Release {{ Math.round(control.control.releaseDuration * 1000) }} мс · Bounce {{ control.control.releaseBounce }} · <span role="status">Нажатий: {{ clicks }}</span>
        </p>
      </section>
      <section ref="segmentScope" class="motion-lab__example" :data-motion-profile="segmentProfile" aria-labelledby="motion-segment-title">
        <h3 id="motion-segment-title">02 · SegmentedControl: движение индикатора</h3>
        <p class="editorial-meta">Переключай одной или несколькими вкладками подряд. Индикатор движется горизонтально, сами кнопки остаются неподвижными.</p>
        <SegmentedControl v-model="segmentProfile" label="Характер индикатора" :options="profiles"/>
        <MotionSegmentPreview v-if="segment"/>
        <p v-if="segment" class="editorial-meta">{{ Math.round(segment.segment.duration * 1000) }} мс · Bounce {{ segment.segment.bounce }}</p>
      </section>
      <section ref="resizeScope" class="motion-lab__example" :data-motion-profile="resizeProfile" aria-labelledby="motion-resize-title">
        <h3 id="motion-resize-title">03 · Смена содержимого и геометрии</h3>
        <p class="editorial-meta">При росте — более заметный захлёст за новый размер. При сжатии — небольшое предварительное расширение, затем движение к цели. В спокойном варианте подготовка и захлёст отключены.</p>
        <SegmentedControl v-model="resizeProfile" label="Характер размера" :options="profiles"/>
        <template v-if="resize">
          <MotionSizePreview :tokens="resize" :reduced="reduced" axis="width"/>
          <MotionSizePreview :tokens="resize" :reduced="reduced" axis="height"/>
          <p class="editorial-meta">{{ Math.round(resize.resize.duration * 1000) }} мс · Рост {{ resize.resize.growBounce }} · Сжатие {{ resize.resize.bounce }} · Anticipation {{ Math.round(resize.resize.anticipationDuration * 1000) }} мс</p>
        </template>
      </section>
      <section class="motion-lab__example" aria-labelledby="motion-playback-title">
        <h3 id="motion-playback-title">04 · Реальный компонент: запуск, отмена и пауза</h3>
        <p class="editorial-meta">Имитация загрузки без аудио. Быстрое переключение не наслаивает подписи; короткая «Отмена» не раздувает кнопку. Можно прервать загрузку повторным нажатием.</p>
        <div v-for="(example, index) in playbackCases" :key="example.label" class="tw:flex tw:flex-wrap tw:items-center tw:gap-3">
          <PodcastPlayButton presentation="text" :episode-title="example.label" :status="example.status" @toggle="togglePlayback(index)"/>
          <span class="editorial-meta">{{ example.label }} · {{ example.delay }} мс</span>
        </div>
      </section>
      <section class="motion-lab__example" aria-labelledby="motion-panel-title">
        <h3 id="motion-panel-title">05 · Спокойный пространственный переход</h3>
        <p class="editorial-meta">Большая поверхность без захлёста. Это ориентир, а не переработка PDF-ридера.</p>
        <BaseButton class="tw:justify-self-start" :aria-expanded="panel" @click="panel=!panel">Переключить панель</BaseButton>
        <motion.div v-if="resize" layout class="motion-lab__panel tw:p-4 tw:rounded-card tw:bg-control"
                    :class="{ 'motion-lab__panel--right': panel }"
                    :transition="{ layout:{type:'tween', duration: reduced ? 0 : resize.spatialPanel, ease:'easeInOut'} }">
          <motion.div layout class="tw:rounded-small tw:p-4 tw:bg-paper"
                      :transition="{layout:{type:'tween', duration: reduced ? 0 : resize.spatialPanel,ease:'easeInOut'}}">
            Пространственное движение
          </motion.div>
        </motion.div>
      </section>
      <section class="motion-lab__example" aria-labelledby="motion-micro-title">
        <h3 id="motion-micro-title">06 · Микропереходы без захлёста</h3>
        <p class="editorial-meta">Проверь реальные компоненты: <a class="tw:underline" href="#podcast-chart-demo">номер и кнопка в чарте</a>,
          <a class="tw:underline" href="#podcast-timeline-demo">точная шкала перемотки</a>,
          <a class="tw:underline" href="#podcast-covers">обложки и skeleton</a>,
          <a class="tw:underline" href="#article-body-demo">фотографии и индикаторы галереи</a>.
          Цвет и прозрачность меняются без пружины; при перетаскивании шкала следует за указателем.</p>
      </section>
      <section class="motion-lab__example" aria-labelledby="motion-spatial-title">
        <h3 id="motion-spatial-title">07 · Реальный пространственный переход</h3>
        <p class="editorial-meta">Меняй панели подряд или добавляй строки во время роста. MotionSwap меняет настоящую высоту без захлёста, прерывается и возвращается к естественному размеру.</p>
        <SegmentedControl v-model="spatialState" label="Высота панели" :options="spatialOptions"/>
        <BaseButton class="tw:justify-self-start" :disabled="spatialState !== 'long'" @click="extraSpatialRows=!extraSpatialRows">Добавить / убрать строки</BaseButton>
        <MotionSwap :state="spatialState">
          <div :key="spatialState" class="tw:grid tw:gap-3 tw:p-4 tw:rounded-card tw:bg-control">
            <p v-for="row in spatialState === 'short' ? 1 : spatialState === 'medium' ? 3 : extraSpatialRows ? 9 : 6" :key="row" class="tw:p-3 tw:rounded-small tw:bg-paper">{{ spatialOptions.find(option => option.value === spatialState)?.label }} панель · {{ row }}</p>
          </div>
        </MotionSwap>
      </section>
      <section class="motion-lab__example" aria-labelledby="motion-filter-title">
        <h3 id="motion-filter-title">08 · Раскрытие фильтров</h3>
        <p class="editorial-meta">В <a class="tw:underline" href="#catalog-filters">реальном компоненте фильтров</a> панель движется вниз с лёгким захлёстом и возвратом. Это эталон общего surface-reveal: 320 мс visualDuration, bounce 0.4. Масштаб, высота мобильной раскладки, непрозрачность и закрытие не пружинят.</p>
      </section>
      <section class="motion-lab__example" aria-labelledby="motion-floating-title">
        <h3 id="motion-floating-title">09 · Захлёст меню и плавающих панелей</h3>
        <p class="editorial-meta">Сравни <a class="tw:underline" href="#catalog-filters">фильтр</a>, <a class="tw:underline" href="#mobile-menu-demo">мобильное меню</a>, <a class="tw:underline" href="#dialog-sheet-demo">нижнюю панель</a> и <a class="tw:underline" href="#podcast-player-demo">плеер</a>. Один профиль пружины, разные направления и ход; захлёст большой панели ограничен 4 px без обрезания вершины. В обычном PDF-ридере нижняя панель использует тот же профиль; прозрачность, закрытие и полноэкранный переход остаются независимыми.</p>
      </section>
    </div>
  </MotionConfig>
</template>

<style scoped>
.motion-lab__example {
  min-inline-size: 0;
  display: grid;
  gap: var(--space-3);
  padding: var(--space-4);
  border: var(--border-width) solid var(--border-subtle);
  border-radius: var(--radius-card);
  background: var(--color-surface);
}
.motion-lab__example h3, .motion-lab__example p { margin: 0; }
.motion-lab__panel { display: flex; justify-content: flex-start; }
.motion-lab__panel--right { justify-content: flex-end; }
</style>
