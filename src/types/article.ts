import type {Preview, Publication} from './content'

export type ArticlePreview = Preview & Partial<Publication>

export interface ArticleImage {
    url: string
    caption: string
    alt: string
    width?: number
    height?: number
}

export type ArticleBlock =
    | { kind: 'paragraph'; text: string; alignment?: string }
    | { kind: 'heading'; text: string; level: number }
    | { kind: 'image'; image: ArticleImage }
    | { kind: 'quote'; text: string; caption: string; alignment?: string }
    | { kind: 'gallery'; images: ArticleImage[] }

export interface Contributor {
    id: number
    name: string
    role: string
}

export interface Article extends Preview {
    description?: string
    tags: string[]
    blocks: ArticleBlock[] | null
    hasUnknownBlocks: boolean
    publishedAt?: string
    minutes?: number
    authors: Contributor[]
}

export interface Author extends Contributor {
    avatar?: string
    description?: string
    socials: { href: string; label: string }[]
}
