import { ref, readonly, type InjectionKey } from 'vue'
import type { Pinia } from 'pinia'
import { usePlayerStore } from '@/stores/player'
import { usePodcastChartStore } from '@/stores/podcastChart'
import type { Episode } from '@/types/content'
import { demoDurations, demoEpisodes, demoSeries, type PodcastScenario } from './podcastFixtures'

// Only installed by the showcase entry. Components keep their real rendering and
// state subscriptions; demo actions never call the API or set an Audio source.
export function createPodcastDemo(pinia: Pinia) {
  const player = usePlayerStore(pinia)
  const chart = usePodcastChartStore(pinia)
  for (const episode of demoEpisodes) {
    const duration = demoDurations[episode.id]
    if (duration !== undefined) player.durations.set(episode.source, duration)
  }
  const scenario = ref<PodcastScenario>('ready')
  const chartItems = demoEpisodes.map(episode => ({ ...episode, seriesId: demoSeries.id, releaseDate: episode.date, cover: episode.cover }))

  function clearTrack() {
    player.track = undefined
    player.currentId = null
    player.position = 0
    player.duration = undefined
    player.canSeek = false
    player.status = 'idle'
  }

  function setTrack(episode: Episode, status: typeof player.status, position = 0) {
    player.track = episode
    player.currentId = episode.id
    player.position = position
    player.duration = demoDurations[episode.id]
    player.canSeek = player.duration !== undefined && status !== 'loading' && status !== 'error'
    player.status = status
  }

  function select(next: PodcastScenario) {
    scenario.value = next
    clearTrack()
    chart.loading = next === 'list-loading'
    chart.error = next === 'list-error'
    chart.chart = chart.loading || chart.error
      ? undefined
      : { items: next === 'empty' ? [] : chartItems, releases: next === 'empty' ? [] : chartItems, latestPublished: next === 'empty' ? undefined : chartItems[0], incomplete: false }

    if (next === 'ready') setTrack(demoEpisodes[0], 'idle')
    if (next === 'playing') setTrack(demoEpisodes[0], 'playing', 199)
    if (next === 'paused') setTrack(demoEpisodes[0], 'idle', 199)
    if (next === 'audio-loading') setTrack(demoEpisodes[0], 'loading')
    if (next === 'audio-error') setTrack(demoEpisodes[0], 'error')
    if (next === 'no-duration') setTrack(demoEpisodes[2], 'idle')
  }

  chart.loadDurations = () => {}
  chart.load = async (force = false) => {
    if (force) select('ready')
  }
  player.toggle = async (episode) => {
    if (!demoEpisodes.some(item => item.source === episode.source)) return
    const same = player.currentId === episode.id && player.track?.source === episode.source
    const wasPlaying = same && player.status === 'playing'
    const wasLoading = same && player.status === 'loading'
    setTrack(episode, wasPlaying || wasLoading ? 'idle' : 'playing', same ? player.position : 0)
    scenario.value = wasPlaying ? 'paused' : wasLoading ? 'ready' : 'playing'
  }
  player.seek = (position) => {
    if (player.canSeek && player.duration && Number.isFinite(position)) {
      player.position = Math.max(0, Math.min(position, player.duration))
    }
  }
  player.stop = () => {
    clearTrack()
    scenario.value = 'ready'
  }
  select('ready')
  return { player, scenario: readonly(scenario), select }
}

export const podcastDemoKey: InjectionKey<ReturnType<typeof createPodcastDemo>> = Symbol('showcase-podcast-demo')
