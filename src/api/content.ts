import type { Podcast, Publication } from '@/types/content'
import { apiClient } from './client'

// Точные пути будут зафиксированы после завершения аудита сетевых запросов сайта.
export async function fetchPublications(): Promise<Publication[]> {
  const { data } = await apiClient.get<Publication[]>('/api/publications')
  return data
}

export async function fetchPodcasts(): Promise<Podcast[]> {
  const { data } = await apiClient.get<Podcast[]>('/api/podcasts')
  return data
}
