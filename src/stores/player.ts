import { ref, shallowReactive } from 'vue'
import { defineStore } from 'pinia'
import type { Episode, PlaybackStatus } from '@/types/content'

export const usePlayerStore = defineStore('player', () => {
  const currentId = ref<number | null>(null)
  const status = ref<PlaybackStatus>('idle')
  const track = ref<Episode>()
  const position = ref(0)
  const duration = ref<number>()
  const canSeek = ref(false)
  const durations = shallowReactive(new Map<string, number>())
  const media = new Audio()
  function updateTime() {
    position.value = Number.isFinite(media.currentTime) ? media.currentTime : 0
    duration.value = Number.isFinite(media.duration) && media.duration > 0 ? media.duration : undefined
    canSeek.value = duration.value !== undefined && media.seekable.length > 0
    // Reuse measured durations without another request. A stale event from an
    // old source must not assign its duration to the newly selected track.
    if (track.value && duration.value !== undefined && media.currentSrc === track.value.source) {
      durations.set(track.value.source, duration.value)
    }
  }
  function seek(value: number) {
    if (!duration.value || !canSeek.value || !Number.isFinite(value)) return
    const target = Math.max(0, Math.min(duration.value, value))
    media.currentTime = target
    position.value = media.currentTime
  }
  media.addEventListener('timeupdate', updateTime)
  media.addEventListener('durationchange', updateTime)
  media.addEventListener('loadedmetadata', updateTime)
  media.addEventListener('progress', updateTime)
  media.addEventListener('ended', ended)
  media.addEventListener('error', playbackError)
  let request = 0

  function clearSource(media: HTMLAudioElement) {
    media.pause()
    position.value = 0
    duration.value = undefined
    canSeek.value = false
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
    if (!episode.source) return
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
      position.value = 0
      duration.value = undefined
      canSeek.value = false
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
      if (attempt === request) {
        canSeek.value = false
        status.value = 'error'
      }
    } finally {
      clearTimeout(timeout)
    }
  }

  function ended() {
    if (status.value === 'playing') status.value = 'idle'
  }

  function playbackError() {
    canSeek.value = false
    if (status.value === 'playing') status.value = 'error'
  }

  return { track, currentId, status, position, duration, canSeek, durations, seek, toggle, stop, ended, playbackError }
})
