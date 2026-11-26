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
