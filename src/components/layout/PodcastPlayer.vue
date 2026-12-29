<script setup lang="ts">
import {ref, watch} from 'vue'
import {usePlayerStore} from '@/stores/player'
import IconButton from '@/components/atoms/IconButton.vue'
import PodcastPlayButton from '@/components/atoms/PodcastPlayButton.vue'
import PodcastTimeline from '@/components/atoms/PodcastTimeline.vue'
import {useManagedPlayerReveal} from '@/motion/playerReveal'

defineProps<{ inline?: boolean; managed?: boolean }>()
const player = usePlayerStore()
const reveal = useManagedPlayerReveal()
const panel = ref<HTMLElement>()
let opener: HTMLElement | undefined

watch(() => Boolean(player.track), (open) => {
  const active = document.activeElement
  if (open && active instanceof HTMLElement && !panel.value?.contains(active)) opener = active
})

function close() {
  const active = document.activeElement
  if (panel.value?.contains(active)) {
    const goal = opener?.isConnected && opener !== document.body
        ? opener
        : panel.value.closest('.site-shell')?.querySelector<HTMLElement>('.header .brand')
        ?? panel.value.closest('.podcast-example')?.querySelector<HTMLElement>('h3')
    goal?.focus({preventScroll: true})
  }
  player.stop()
  opener = undefined
}
</script>

<template>
  <Transition name="mini-player" v-bind="managed ? reveal : {}">
    <aside v-if="player.track" ref="panel" class="mini-player tw:fixed tw:layer-player tw:mx-auto tw:box-border tw:grid tw:items-center tw:p-player-padding tw:text-primary tw:bg-paper tw:rounded-card tw:shadow-floating-panel tw:type-body" :class="{ 'mini-player--inline': inline, 'mini-player--managed': managed, 'mini-player--loading': player.status === 'loading' }" aria-label="Плеер">
      <span class="mini-player__loading-surface editorial-shimmer" aria-hidden="true"/>
      <PodcastPlayButton class="mini-player__toggle" :status="player.status" :episode-title="player.track.title"
                         @toggle="player.track && player.toggle(player.track)"/>
      <IconButton class="mini-player__next" icon="skip_next" label="Следующий выпуск"
                  :disabled="!player.nextEpisode" @click="player.next()"/>
      <div class="mini-player__copy">
        <span v-if="player.status === 'error'" class="mini-player__error">Нет аудио</span>
        <template v-else>
          <strong class="mini-player__title" :title="player.track.title">{{ player.track.title }}</strong>
          <span class="mini-player__meta" :title="player.track.series">{{ player.track.series }}</span>
        </template>
      </div>
      <PodcastTimeline :key="player.track.source" class="mini-player__timeline"
                       :duration="player.duration ?? player.durations.get(player.track.source)"
                       :position="player.position" :available="player.canSeek"
                       :label="`Позиция воспроизведения: ${player.track.title}`" @seek="player.seek"/>
      <IconButton class="mini-player__close" icon="close" label="Закрыть плеер" @click="close"/>
      <span class="sr-only mini-player__status" role="status">{{ player.status === 'loading' ? 'Загрузка…' : player.status === 'error' ? 'Нет аудио' : '' }}</span>
    </aside>
  </Transition>
</template>
