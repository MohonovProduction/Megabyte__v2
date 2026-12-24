import type { Episode } from '../types/content'

export function episodeQueue(current: Episode, episodes: readonly Episode[], now = Date.now()) {
  if (!current.seriesId) return []
  return episodes.filter(item => item.seriesId === current.seriesId && item.source && Date.parse(item.date) <= now)
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date) || a.id - b.id)
}
