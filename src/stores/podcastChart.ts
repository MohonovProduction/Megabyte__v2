import { defineStore } from 'pinia'
import { shallowRef, ref } from 'vue'
import { fetchPodcastChart } from '@/api/content'

export const usePodcastChartStore = defineStore('podcast-chart', () => {
  const chart = shallowRef<Awaited<ReturnType<typeof fetchPodcastChart>>>()
  const loading = ref(false)
  const error = ref(false)
  async function load(force = false) {
    if (loading.value || (!force && chart.value)) return
    loading.value = true
    error.value = false
    try {
      chart.value = await fetchPodcastChart()
    } catch {
      error.value = true
    } finally {
      loading.value = false
    }
  }
  return { chart, loading, error, load }
})
