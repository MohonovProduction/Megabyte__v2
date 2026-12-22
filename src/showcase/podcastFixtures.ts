import type { Episode, PodcastSeries } from '@/types/content'
import cover from './podcast-cover.svg'

export const demoSeries: PodcastSeries = {
  id: 1,
  title: 'Голоса редакции',
  description: 'Демонстрационная серия для проверки длинных названий, обложек и состояний плеера.',
  episodes_count: 3,
  cover,
}

export const demoEpisodes: (Episode & { description: string })[] = [
  {
    id: 1,
    title: 'Как рождается номер студенческой газеты',
    series: demoSeries.title,
    date: '2026-12-17',
    description: 'Первый выпуск в демонстрационной выдаче.',
    source: 'showcase:episode-1',
    cover,
  },
  {
    id: 2,
    title: 'Кто придумал записывать звуки города',
    series: demoSeries.title,
    date: '2026-12-12',
    description: 'Второй выпуск в демонстрационной выдаче, без обложки.',
    source: 'showcase:episode-2',
  },
  {
    id: 3,
    title: 'Чем живёт редакция после выпуска',
    series: demoSeries.title,
    date: '2026-12-07',
    description: 'Выпуск без метаданных о длительности.',
    source: 'showcase:episode-3',
    cover,
  },
]

export const demoDurations: Partial<Record<number, number>> = { 1: 4354, 2: 1387 }

export const podcastScenarios = [
  { id: 'ready', label: 'Готов' },
  { id: 'list-loading', label: 'Загрузка списка' },
  { id: 'audio-loading', label: 'Загрузка аудио' },
  { id: 'playing', label: 'Воспроизведение' },
  { id: 'paused', label: 'Пауза' },
  { id: 'no-duration', label: 'Без длительности' },
  { id: 'audio-error', label: 'Ошибка аудио' },
  { id: 'list-error', label: 'Ошибка списка' },
  { id: 'empty', label: 'Пусто' },
] as const

export type PodcastScenario = typeof podcastScenarios[number]['id']

export const episodeStates = [
  { id: 'idle', label: 'Готов' },
  { id: 'loading', label: 'Загрузка аудио' },
  { id: 'playing', label: 'Воспроизведение' },
  { id: 'error', label: 'Ошибка аудио' },
] as const
