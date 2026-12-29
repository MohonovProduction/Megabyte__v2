import type {Episode} from '../types/content'

export const playbackResumeKey = 'megabyte-podcast-resume-v1'
export const playbackResumeVersion = 1

export interface PlaybackResume {
    version: typeof playbackResumeVersion
    episode: Episode
    position: number
}

type ResumeStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function validId(value: unknown): value is number {
    return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function validText(value: unknown): value is string {
    return typeof value === 'string' && value.trim().length > 0
}

function sourceUrl(value: unknown): string | undefined {
    if (typeof value !== 'string') return
    try {
        const url = new URL(value)
        if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) return url.href
    } catch { /* Corrupted or relative URL. */ }
}

/** Copy only the fields needed to identify and display a previously played episode. */
export function playbackResume(episode: unknown, position: unknown): PlaybackResume | undefined {
    if (!episode || typeof episode !== 'object' || typeof position !== 'number' || !Number.isFinite(position) || position < 0) return
    const item = episode as Record<string, unknown>
    const source = sourceUrl(item.source)
    if (!validId(item.id) || !validId(item.seriesId) || !validText(item.title) || !validText(item.series) ||
        !validText(item.date) || !Number.isFinite(Date.parse(item.date)) || !source) return
    return {
        version: playbackResumeVersion,
        episode: {id: item.id, seriesId: item.seriesId, source, title: item.title, series: item.series, date: item.date},
        position,
    }
}

export function readPlaybackResume(storage: ResumeStorage | undefined): PlaybackResume | undefined {
    try {
        const raw = storage?.getItem(playbackResumeKey)
        if (!raw) return
        const data = JSON.parse(raw)
        if (data?.version === playbackResumeVersion) return playbackResume(data.episode, data.position)
    } catch { /* Unavailable storage or an invalid record must not block playback. */ }
}

export function writePlaybackResume(storage: ResumeStorage | undefined, record: PlaybackResume | undefined) {
    try {
        if (record) storage?.setItem(playbackResumeKey, JSON.stringify(record))
        else storage?.removeItem(playbackResumeKey)
    } catch { /* Playback is independent of storage availability and quota. */ }
}
