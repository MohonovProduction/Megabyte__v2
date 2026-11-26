import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { Podcast } from '@/types/content'

export const usePlayerStore = defineStore('player', () => {
  const current = ref<Podcast | null>(null)
  const playing = ref(false)

  function toggle(podcast?: Podcast) {
    if (podcast) current.value = podcast
    playing.value = !playing.value
  }

  return { current, playing, toggle }
})
