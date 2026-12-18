import { defineStore } from 'pinia'
import { fetchPodcastSeries } from '@/api/content'
import { usePagedContent } from '@/composables/usePagedContent'

const seriesPerRequest = 12

// Keep the expanded list when opening a series or navigating back in this session.
export const usePodcastSeriesCatalog = defineStore('podcast-series-catalog', () => usePagedContent(async offset => {
  const page = await fetchPodcastSeries(offset, seriesPerRequest)
  return { ...page, nextOffset: page.nextOffset !== null && page.nextOffset > offset ? page.nextOffset : null }
}, item => item.id))
