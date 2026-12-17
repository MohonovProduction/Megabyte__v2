import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { Episode } from '@/types/content'

export const usePlayerStore = defineStore('player', () => {
  const currentId = ref<number | null>(null)
  const status = ref<'idle' | 'loading' | 'playing' | 'error'>('idle')
  const track = ref<Episode>()
  const media = new Audio()
  media.addEventListener('ended', ended)
  media.addEventListener('error', playbackError)
  let request = 0

  function clearSource(media: HTMLAudioElement) {
    media.pause()
    media.removeAttribute('src')
    media.load()
  }

  function stop() {
    track.value = undefined
    request++
    clearSource(media)
    currentId.value = null
    status.value = 'idle'
  }

  async function toggle(episode: Episode) {
    if (track.value?.source !== episode.source) currentId.value = null
    track.value = episode
    if (episode.id === currentId.value && (status.value === 'playing' || status.value === 'loading')) {
      request++
      if (status.value === 'loading') {
        clearSource(media)
        currentId.value = null
      } else {
        media.pause()
      }
      status.value = 'idle'
      return
    }

    if (episode.id !== currentId.value || status.value === 'error') {
      media.pause()
      media.src = episode.source
      currentId.value = episode.id
    }

    const attempt = ++request
    status.value = 'loading'

    const timeout = setTimeout(() => {
      if (attempt === request && status.value === 'loading') {
        request++
        clearSource(media)
        status.value = 'error'
      }
    }, 15_000)

    try {
      await media.play()
      if (attempt === request) status.value = 'playing'
    } catch {
      if (attempt === request) status.value = 'error'
    } finally {
      clearTimeout(timeout)
    }
  }

  function ended() {
    if (status.value === 'playing') status.value = 'idle'
  }

  function playbackError() {
    if (status.value === 'playing') status.value = 'error'
  }

  return { track, currentId, status, toggle, stop, ended, playbackError }
})
