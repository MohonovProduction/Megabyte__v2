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
export const fetchPodcastSeries = (offset: number, limit: number) => fetchPage<PodcastSeries>('/api/podcasts/', offset, limit)
