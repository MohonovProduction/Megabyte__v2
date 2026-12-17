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

export async function fetchSeries(id: string, signal: AbortSignal) {
  const { data } = await apiClient.get<PodcastSeries & { series: SeriesEpisode[] }>('/api/podcasts/' + id, { signal })
  const episodes = (data.series ?? []).map(item => ({
    ...item, date: item.releaseDate, series: data.title, cover: data.cover,
  })).sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
  return { ...data, episodes }
}
