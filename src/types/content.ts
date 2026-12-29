export type Topic = 'all' | 'study' | 'science' | 'daily' | 'entertainment'

export interface Publication {
    id: number
    title: string
    excerpt: string
    topic: Exclude<Topic, 'all'>
    date: string
    image?: string
}

export interface Podcast {
    id: number
    title: string
    subtitle: string
    audioUrl?: string
}

export interface Preview {
    id: number
    title: string
    cover?: string
}

export interface Paper extends Preview {
    date: string
}

export interface PodcastSeries extends Preview {
    description: string
    episodes_count: number | string
}

export type PlaybackStatus = 'idle' | 'loading' | 'playing' | 'error'

export interface Episode extends Preview {
    seriesId?: number
    series: string
    date: string
    source: string
    description?: string
}

export interface Story {
    href: string
    image?: string
    title: string
    description?: string
}
