import type { Topic } from '@/types/content'
import { apiClient } from './client'
import { fetchPage } from './content'
import type { Article, ArticleBlock, ArticleBodyContent, ArticleImage, ArticlePreview, Author, Contributor } from '@/types/article'
import { formatEditorialDate, webUrl } from '@/utils/editorialContent'
import { parseLegacyArticle } from '@/utils/legacyArticle'

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {}
}

function string(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function array(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function image(value: unknown): ArticleImage | undefined {
  const data = record(value)
  const file = record(data.file)
  const url = webUrl(file.url ?? data.url)
  if (!url) return
  const width = Number(file.width ?? data.width)
  const height = Number(file.height ?? data.height)
  const hasSize = Number.isSafeInteger(width) && width > 0 && Number.isSafeInteger(height) && height > 0
  return { url, caption: string(data.caption), alt: string(data.alt), ...(hasSize ? { width, height } : {}) }
}

function articleBlock(value: unknown): ArticleBlock | undefined {
  const entry = record(value)
  const data = record(entry.data)
  const text = string(data.text)
  const tune = record(entry.tunes).blockAlignment
  const alignment = string(record(tune).alignment ?? tune ?? data.alignment)

  switch (entry.type) {
    case 'paragraph':
      return { kind: 'paragraph', text, alignment }
    case 'Header':
    case 'header': {
      const level = Number(data.level)
      return { kind: 'heading', text, level: Number.isInteger(level) ? Math.min(6, Math.max(2, level)) : 2 }
    }
    case 'Image':
    case 'image': {
      const figure = image(data)
      if (figure) return { kind: 'image', image: figure }
      return
    }
    case 'Quote':
    case 'quote':
      return { kind: 'quote', text, caption: string(data.caption), alignment }
    case 'carousel': {
      const images = array(entry.data).map(image).filter((frame): frame is ArticleImage => Boolean(frame))
      if (images.length) return { kind: 'gallery', images }
    }
  }
}

function contributor(value: unknown): Contributor {
  const data = record(value)
  const rawName = string(data.name)
  const parts = rawName.split(/\s+/)
  // Both article credits and profiles currently use "Фамилия Имя".
  const name = parts.length === 2 ? parts.reverse().join(' ') : rawName
  return { id: Number(data.id), name, role: string(data.role) }
}

function preview(value: unknown): ArticlePreview & { publishedAt: string } {
  const data = record(value)
  const topic = data.topic
  return {
    id: Number(data.id),
    title: string(data.title),
    cover: webUrl(data.cover),
    excerpt: string(data.description),
    publishedAt: string(data.published_date),
    date: formatEditorialDate(string(data.published_date)),
    topic: topic === 'study' || topic === 'science' || topic === 'daily' || topic === 'entertainment' ? topic : undefined,
  }
}

export async function fetchArticle(id: string, signal?: AbortSignal): Promise<Article> {
  const { data } = await apiClient.get<Record<string, unknown>>(`/api/catalog/articles/${id}`, { signal })
  const rawBlocks = record(data.body).blocks
  const blocks = Array.isArray(rawBlocks) && Number(data.generation) === 2 ? rawBlocks : null
  const normalized = blocks?.map(articleBlock).filter((block): block is ArticleBlock => Boolean(block))
  let body: ArticleBodyContent = { kind: 'unavailable' }
  if (normalized && (normalized.length || blocks?.length === 0)) {
    body = { kind: 'blocks', blocks: normalized, hasOmittedContent: normalized.length !== blocks?.length }
  } else if (Number(data.generation) === 1 && typeof data.body === 'string') {
    const legacy = parseLegacyArticle(data.body, Number(data.id))
    if (legacy.hasContent) body = { kind: 'legacy', nodes: legacy.nodes, hasOmittedContent: legacy.hasOmittedContent }
  }
  const minutes = Number(data.reading_time)
  return {
    id: Number(data.id),
    title: string(data.title),
    cover: webUrl(data.cover),
    description: string(data.description) || undefined,
    publishedAt: string(data.published_date) || undefined,
    minutes: Number.isInteger(minutes) && minutes > 0 ? minutes : undefined,
    body,
    tags: [...new Set(array(data.tag).map(string).filter(Boolean))],
    authors: array(data.authors).map(contributor).filter((person) => person.name),
  }
}

export async function fetchRecommendations(id: string, signal?: AbortSignal) {
  const { data } = await apiClient.get<unknown[]>(`/api/catalog/articles/${id}/recommended/`, { signal })
  return data.map(preview).filter((item) => item.title && Number.isSafeInteger(item.id) && item.id > 0)
}

export async function fetchAuthor(id: string, signal?: AbortSignal): Promise<Author> {
  const { data } = await apiClient.get<Record<string, unknown>>(`/api/authors/${id}`, { signal })
  return {
    ...contributor(data),
    avatar: webUrl(data.avatar),
    description: string(data.description) || undefined,
    socials: array(data.socials).flatMap((value) => {
      const social = record(value)
      const href = webUrl(social.link)
      const label = string(social.label) || string(social.type)
      return href && label ? [{ href, label }] : []
    }),
  }
}

export async function fetchAuthorArticles(id: string, offset: number, limit: number, signal?: AbortSignal) {
  const page = await fetchPage<unknown>(`/api/authors/${id}/articles/`, offset, limit, signal)
  return {
    ...page,
    items: page.items.map(preview).filter((item) => item.title && Number.isSafeInteger(item.id) && item.id > 0),
  }
}

export function recordArticleView(id: string) {
  return apiClient.post(`/api/catalog/articles/viewed/${id}`)
}

export async function fetchTopicArticles(topic: Topic, offset: number, limit: number, signal?: AbortSignal, search = '') {
  const filters = Object.fromEntries(['study', 'science', 'daily', 'entertainment'].map(key =>
    [key, topic === 'all' || topic === key]))
  const { data } = await apiClient.post<{ count: number; results: unknown[] }>('/api/catalog/',
    { topic: filters, search }, { params: { offset, limit }, signal })
  return {
    items: data.results.map(preview),
    total: data.count,
    nextOffset: data.results.length && offset + data.results.length < data.count ? offset + data.results.length : null,
  }
}

export async function fetchTeam(signal: AbortSignal) {
  const { data } = await apiClient.get<unknown[]>('/api/authors/', { signal })
  return data.map(record).map(group => ({
    role: string(group.name_plural),
    people: array(group.users).map(record).map(user => ({
      id: Number(user.id), name: contributor(user).name, avatar: webUrl(user.avatar),
    })).filter(user => Number.isSafeInteger(user.id) && user.id > 0 && user.name),
  })).filter(group => group.people.length)
}
