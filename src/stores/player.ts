import {episodeQueue} from '@/utils/episodeQueue'
import {fetchSeries} from '@/api/content'
import {playbackResume, readPlaybackResume, writePlaybackResume} from '@/utils/playbackResume'
import {usePodcastChartStore} from './podcastChart'
import {computed, shallowRef, ref, shallowReactive, onScopeDispose} from 'vue'
import {defineStore} from 'pinia'
import {isAxiosError} from 'axios'
import type {Episode, PlaybackStatus} from '@/types/content'

const persistenceInterval = 1000

export const usePlayerStore = defineStore('player', () => {
    const currentId = ref<number | null>(null)
    const status = ref<PlaybackStatus>('idle')
    const track = ref<Episode>()
    const queue = shallowRef<Episode[]>([])
    const nextEpisode = computed(() => {
        const index = queue.value.findIndex(item => item.id === track.value?.id && item.source === track.value.source)
        return index < 0 ? undefined : queue.value[index + 1]
    })

    function next() {
        if (nextEpisode.value) return toggle(nextEpisode.value, queue.value)
    }

    const position = ref(0)
    const duration = ref<number>()
    const canSeek = ref(false)
    const durations = shallowReactive(new Map<string, number>())

    // Each selected source owns its own element. Delayed media events from a
    // removed source cannot mutate the current track or its persisted position.
    let media: HTMLAudioElement | undefined
    let request = 0
    let pendingPosition: number | undefined
    let attemptedSeekRange: string | undefined
    let resumeWaiter: ((restored: boolean) => void) | undefined
    let hasPlayed = false
    let persistenceEnabled = false
    let storage: Storage | undefined
    let lastWrite = -Infinity
    let queueRequest: AbortController | undefined
    let validationPending = false
    let restoringTrack = false

    function currentSource(candidate: HTMLAudioElement) {
        return media === candidate && Boolean(track.value) && candidate.currentSrc === track.value?.source
    }

    function persist(force = false) {
        if (!persistenceEnabled || !hasPlayed || !track.value) return
        const now = Date.now()
        if (!force && now - lastWrite < persistenceInterval) return
        const record = playbackResume(track.value, pendingPosition ?? position.value)
        if (!record) return
        writePlaybackResume(storage, record)
        lastWrite = now
    }

    function clearResume() {
        if (persistenceEnabled) writePlaybackResume(storage, undefined)
        hasPlayed = false
        lastWrite = -Infinity
    }

    function settleResume(candidate: HTMLAudioElement) {
        if (media !== candidate || pendingPosition !== undefined || validationPending) return
        candidate.muted = false
        resumeWaiter?.(true)
        resumeWaiter = undefined
    }

    function updateTime(candidate: HTMLAudioElement) {
        if (!currentSource(candidate)) return
        duration.value = Number.isFinite(candidate.duration) && candidate.duration > 0 ? candidate.duration : undefined
        canSeek.value = duration.value !== undefined && candidate.seekable.length > 0
        if (track.value && duration.value !== undefined) durations.set(track.value.source, duration.value)
        // Do not replace a restored position with the new element's initial
        // zero while metadata and seekable ranges are still arriving. Unlock
        // sound only after the actual seek has landed, not when it was requested.
        if (pendingPosition !== undefined) {
            if (restoringTrack && duration.value !== undefined && pendingPosition >= duration.value) {
                // A shortened recording or one already at its end is not a
                // valid resume point for a newly restored episode.
                stop()
                return
            }
            if (duration.value !== undefined) pendingPosition = Math.min(duration.value, pendingPosition)
            const target = pendingPosition
            position.value = target
            if (validationPending || duration.value === undefined || candidate.seeking) return
            if (Math.abs(candidate.currentTime - target) < .1) {
                pendingPosition = undefined
                attemptedSeekRange = undefined
                settleResume(candidate)
                return
            }
            for (let i = 0; i < candidate.seekable.length; i++) {
                const start = candidate.seekable.start(i), end = candidate.seekable.end(i)
                const range = start + ':' + end + ':' + target
                if (start <= target && target <= end && range !== attemptedSeekRange) {
                    attemptedSeekRange = range
                    try { candidate.currentTime = target } catch { attemptedSeekRange = undefined }
                    break
                }
            }
        } else {
            position.value = Number.isFinite(candidate.currentTime) ? Math.max(0, candidate.currentTime) : 0
        }
    }

    function seek(value: number) {
        const candidate = media
        if (!candidate || !currentSource(candidate) || !duration.value || !canSeek.value || !Number.isFinite(value)) return
        const target = Math.max(0, Math.min(duration.value, value))
        if (pendingPosition !== undefined) {
            restoringTrack = false
            pendingPosition = target
            attemptedSeekRange = undefined
            updateTime(candidate)
            persist(true)
            return
        }
        try {
            candidate.currentTime = target
            position.value = target
            persist(true)
        } catch { /* A source may become unseekable between UI and the event. */ }
    }

    function releaseMedia() {
        const old = media
        media = undefined
        attemptedSeekRange = undefined
        resumeWaiter?.(false)
        resumeWaiter = undefined
        canSeek.value = false
        if (old) {
            old.pause()
            old.removeAttribute('src')
            old.load()
        }
    }

    function openMedia(episode: Episode, restoring = false) {
        const candidate = new Audio()
        media = candidate
        if (restoring) candidate.preload = 'metadata'
        if (validationPending || (pendingPosition !== undefined && pendingPosition > 0)) candidate.muted = true
        candidate.addEventListener('timeupdate', () => {
            if (!currentSource(candidate)) return
            updateTime(candidate)
            if (!candidate.ended) persist()
        })
        for (const event of ['durationchange', 'loadedmetadata', 'progress', 'seeked']) {
            candidate.addEventListener(event, () => updateTime(candidate))
        }
        candidate.addEventListener('playing', () => {
            if (!currentSource(candidate) || (status.value !== 'loading' && status.value !== 'playing')) return
            if (pendingPosition === undefined && !validationPending) hasPlayed = true
            updateTime(candidate)
            persist(true)
        })
        candidate.addEventListener('ended', () => {
            if (media === candidate) ended()
        })
        candidate.addEventListener('error', () => {
            if (media === candidate) playbackError()
        })
        candidate.src = episode.source
        return candidate
    }

    function invalidateQueue() {
        queueRequest?.abort()
        queueRequest = undefined
        validationPending = false
    }

    async function restoreQueue(episode: Episode) {
        if (!episode.seriesId) return
        const controller = new AbortController()
        queueRequest = controller
        try {
            const series = await fetchSeries(String(episode.seriesId), controller.signal)
            if (queueRequest !== controller || controller.signal.aborted || track.value?.id !== episode.id ||
                track.value.source !== episode.source) return
            const episodes = episodeQueue(episode, series.episodes)
            const authoritative = episodes.find(item => item.id === episode.id && item.source === episode.source)
            // A deleted or replaced recording is not the same audio, even if
            // the episode ID is reused. Its old timestamp must not be replayed.
            if (!authoritative) {
                stop()
                return
            }
            track.value = authoritative
            queue.value = episodes
        } catch (error) {
            if (queueRequest === controller && isAxiosError(error) &&
                (error.response?.status === 404 || error.response?.status === 410)) stop()
            // A transient catalog failure is not proof of deletion. Preserve
            // the verified local record and leave retry/playback available.
        } finally {
            if (queueRequest === controller) {
                queueRequest = undefined
                validationPending = false
                const candidate = media
                if (candidate) {
                    updateTime(candidate)
                    settleResume(candidate)
                }
            }
        }
    }

    function enablePersistence() {
        if (persistenceEnabled) return
        persistenceEnabled = true
        try { storage = window.localStorage } catch { /* Blocked by browser policy. */ }
        const saved = readPlaybackResume(storage)
        if (saved && !track.value) {
            track.value = saved.episode
            currentId.value = saved.episode.id
            position.value = saved.position
            pendingPosition = saved.position
            hasPlayed = true
            restoringTrack = true
            validationPending = true
            const previousQueue = episodeQueue(saved.episode, usePodcastChartStore().chart?.items ?? [])
            queue.value = previousQueue
            openMedia(saved.episode, true)
            void restoreQueue(saved.episode)
        }
        window.addEventListener('pagehide', flushPlayback)
    }

    function flushPlayback() {
        if (media && currentSource(media)) {
            if (media.ended && pendingPosition === undefined && !validationPending) {
                clearResume()
                return
            }
            updateTime(media)
        }
        persist(true)
    }

    onScopeDispose(() => {
        if (persistenceEnabled) window.removeEventListener('pagehide', flushPlayback)
        request++
        invalidateQueue()
        releaseMedia()
    })

    function stop() {
        invalidateQueue()
        queue.value = []
        track.value = undefined
        request++
        releaseMedia()
        clearResume()
        pendingPosition = undefined
        restoringTrack = false
        position.value = 0
        duration.value = undefined
        currentId.value = null
        status.value = 'idle'
    }

    async function toggle(episode: Episode, series?: readonly Episode[]) {
        if (!episode.source) return
        const same = track.value?.source === episode.source && track.value?.id === episode.id
        if (!same) {
            flushPlayback()
            releaseMedia()
            pendingPosition = undefined
            position.value = 0
            duration.value = undefined
            hasPlayed = false
            restoringTrack = false
            currentId.value = null
        }
        if (series || !same) {
            invalidateQueue()
            queue.value = episodeQueue(episode, series ?? usePodcastChartStore().chart?.items ?? [])
            const candidate = media
            if (same && candidate) {
                updateTime(candidate)
                if (media === candidate) settleResume(candidate)
                else return
            }
        }
        track.value = episode

        if (same && episode.id === currentId.value && (status.value === 'playing' || status.value === 'loading')) {
            request++
            flushPlayback()
            if (status.value === 'loading') {
                // A cancelled load stops fetching. A restored (or already
                // played) position survives cancellation and a later retry.
                pendingPosition = hasPlayed || restoringTrack ? position.value : undefined
                releaseMedia()
                if (!hasPlayed && pendingPosition === undefined) {
                    position.value = 0
                    duration.value = undefined
                }
                currentId.value = null
            } else {
                media?.pause()
            }
            status.value = 'idle'
            return
        }

        if (!media || !same || status.value === 'error') {
            if (same && hasPlayed) pendingPosition = position.value
            releaseMedia()
            if (!hasPlayed && pendingPosition === undefined) {
                position.value = 0
                duration.value = undefined
            }
            openMedia(episode)
        }

        const candidate = media!
        currentId.value = episode.id
        const attempt = ++request
        status.value = 'loading'

        const timeout = setTimeout(() => {
            if (attempt === request && status.value === 'loading' && media === candidate) {
                request++
                flushPlayback()
                pendingPosition = hasPlayed || restoringTrack ? position.value : undefined
                releaseMedia()
                if (!hasPlayed && pendingPosition === undefined) {
                    position.value = 0
                    duration.value = undefined
                }
                status.value = 'error'
            }
        }, 15_000)

        try {
            await candidate.play()
            if (attempt !== request || media !== candidate) return
            // Calling native play in the user's gesture is necessary on mobile.
            // If that gesture was before metadata arrived, the element is muted
            // and stays loading until its real saved position has been reached.
            if ((pendingPosition !== undefined || validationPending) &&
                !await new Promise<boolean>(resolve => { resumeWaiter = resolve })) return
            if (attempt === request && media === candidate) {
                status.value = 'playing'
                restoringTrack = false
                hasPlayed = true
                updateTime(candidate)
                persist(true)
            }
        } catch {
            if (attempt === request && media === candidate) {
                canSeek.value = false
                status.value = 'error'
            }
        } finally {
            clearTimeout(timeout)
        }
    }

    function ended() {
        if (!media || !media.ended || !currentSource(media) ||
            (status.value !== 'playing' && status.value !== 'loading')) return
        // A muted element may fail to reach the saved seek; that is not the
        // end of the listener's actual resumed playback.
        if (pendingPosition !== undefined || validationPending) {
            playbackError()
            return
        }
        request++
        clearResume()
        pendingPosition = undefined
        status.value = 'idle'
        void next()
    }

    function playbackError() {
        // A failing source cannot replace the last confirmed playback.
        // Keep the last known position for a retry of the same episode.
        persist(true)
        request++
        if (hasPlayed) pendingPosition = position.value
        // Unsupported or undecodable restored media should not be reopened on
        // every refresh. Keep its timestamp for an explicit retry this session,
        // but only a successful play may create the next persisted record.
        if (restoringTrack && (media?.error?.code === 3 || media?.error?.code === 4)) clearResume()
        releaseMedia()
        status.value = 'error'
    }

    return {
        nextEpisode,
        next,
        track,
        currentId,
        status,
        position,
        duration,
        canSeek,
        durations,
        seek,
        toggle,
        stop,
        ended,
        playbackError,
        enablePersistence,
    }
})
