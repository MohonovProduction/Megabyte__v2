import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Podcast } from '@/types/content'

export const usePlayerStore = defineStore('player', () => {
  const current = ref<Podcast | null>(null)
  const playing = ref(false)
  const listenedIds = ref<number[]>([])

  function hydrate() {
    try {
      listenedIds.value = JSON.parse(localStorage.getItem('mb-listened-podcasts') || '[]')
    } catch {
      listenedIds.value = []
    }
  }

  function markListened(id: number) {
    if (!listenedIds.value.includes(id)) listenedIds.value.push(id)
    localStorage.setItem('mb-listened-podcasts', JSON.stringify(listenedIds.value))
  }

  function toggle(podcast?: Podcast) {
    if (podcast) {
      current.value = podcast
      markListened(podcast.id)
    }
    playing.value = !playing.value
  }

  const listenedCount = computed(() => listenedIds.value.length)

  return { current, playing, listenedIds, listenedCount, hydrate, markListened, toggle }
})
