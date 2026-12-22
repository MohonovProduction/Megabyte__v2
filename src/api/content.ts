import { publishedReleases } from '@/utils/latestRelease'
import { webUrl } from '@/utils/editorialContent'
import type { Paper, PodcastSeries, Preview } from '@/types/content'
import { apiClient } from './client'

export interface ContentPage<T> {
  items: T[]
  nextOffset: number | null
  total: number
}

export async function fetchPage<T>(path: string, offset: number, limit: number, signal?: AbortSignal): Promise<ContentPage<T>> {
  const { data } = await apiClient.get<{ results: T[]; next: string | null; count: number }>(path, {
    params: { offset, limit },
    signal,
  })

  return {
    items: data.results,
    total: data.count,
    // The API emits HTTP URLs in next, so keep requests on the configured origin.
    nextOffset: data.next && data.results.length ? offset + data.results.length : null,
  }
}

export const fetchFeatured = () => fetchPage<Preview>('/api/catalog/banners/', 0, 4)
export const fetchPapers = (type: 'newspaper' | 'newton', offset: number, limit: number, signal?: AbortSignal) =>
  fetchPage<Paper>(`/api/papers/${type}/`, offset, limit, signal)
export const fetchPodcastSeries = (offset: number, limit: number, signal?: AbortSignal) =>
  fetchPage<PodcastSeries>('/api/podcasts/', offset, limit, signal)

export async function fetchIssue(id: string, signal: AbortSignal) {
  const { data } = await apiClient.get<Paper & { pdf: string; type: string }>('/api/papers/' + id, { signal })
  return { ...data, pdf: webUrl(data.pdf), cover: webUrl(data.cover) }
}

interface SeriesEpisode {
  id: number
  title: string
  releaseDate: string
  description?: string
  source: string
}

export async function fetchSeries(id: string, signal?: AbortSignal) {
  const { data } = await apiClient.get<PodcastSeries & { series: SeriesEpisode[] }>('/api/podcasts/' + id, { signal })
  const episodes = (data.series ?? []).map(item => ({
    ...item, date: item.releaseDate, series: data.title, seriesId: Number(id), cover: webUrl(data.cover),
    source: webUrl(item.source) ?? '',
  })).sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
  return { ...data, episodes }
}

export async function fetchPodcastChart() {
  const seriesIds = new Set<number>()
  let offset: number | null = 0
  while (offset !== null) {
    const page: ContentPage<PodcastSeries> = await fetchPodcastSeries(offset, 30)
    for (const series of page.items) {
      if (Number.isSafeInteger(series.id) && series.id > 0) seriesIds.add(series.id)
    }
    const next = page.nextOffset
    offset = next !== null && next > offset ? next : null
  }

  const queue = [...seriesIds]
  const episodes: Awaited<ReturnType<typeof fetchSeries>>['episodes'] = []
  let failedSeries = 0
  await Promise.all(Array.from({ length: Math.min(queue.length, 4) }, async () => {
    for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
      try {
        const series = await fetchSeries(String(id))
        episodes.push(...series.episodes.filter(episode => episode.title && episode.source && Number.isFinite(Date.parse(episode.date))))
      } catch {
        failedSeries++
      }
    }
  }))
  if (failedSeries && !episodes.length) throw new Error('Podcast chart unavailable')

  const seen = new Set<number>()
  const ordered = episodes.sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || b.id - a.id)
  const items = ordered.filter(episode => {
    if (seen.has(episode.id)) return false
    seen.add(episode.id)
    return true
  })
  const releases = publishedReleases(items).slice(0, 5)

  return {
    items: items.slice(0, 5),
    releases,
    // Home uses the same collected episodes, without changing chart membership/order.
    latestPublished: releases.at(0),
    incomplete: failedSeries > 0,
  }
}
