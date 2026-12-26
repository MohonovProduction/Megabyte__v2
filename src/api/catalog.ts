import { fetchAuthorArticles, fetchTopicArticles } from './articles'
import { rankGroups, type CatalogFilters } from '@/utils/catalog'

type Page = Awaited<ReturnType<typeof fetchTopicArticles>>
type Source = (offset: number, limit: number) => Promise<Page>
type Items = Page['items']

// The archive is newest first. Locate the first publication on or before the requested day.
async function byDay(source: Source, day: string): Promise<Items> {
  let left = 0
  let right = (await source(0, 1)).total
  while (left < right) {
    const mid = Math.floor((left + right) / 2)
    const item = (await source(mid, 1)).items[0]
    if (item && item.publishedAt.slice(0, 10) > day) left = mid + 1
    else right = mid
  }
  const matches: Items = []
  while (true) {
    const page = await source(left, 20)
    const same = page.items.filter(item => item.publishedAt.startsWith(day))
    matches.push(...same)
    if (!page.nextOffset || same.length !== page.items.length) return matches
    left = page.nextOffset
  }
}

async function collect(source: Source) {
  const items: Items = []
  let offset: number | null = 0
  while (offset !== null) {
    const page: Page = await source(offset, 100)
    items.push(...page.items)
    offset = page.items.length ? page.nextOffset : null
  }
  return items
}

export function catalogSource(filters: CatalogFilters, signal: AbortSignal): Source {
  const archive: Source = (offset, limit) => fetchTopicArticles('all', offset, limit, signal)
  const search: Source = (offset, limit) => fetchTopicArticles('all', offset, limit, signal, filters.query)
  const authors: Source[] = filters.authors.map(id => (offset, limit) => fetchAuthorArticles(id, offset, limit, signal))
  // TODO(API): Support server-side tag filtering across the full article archive (see #10).
  // Do not filter just the visible cards.
  if (!filters.day && authors.length + Number(!!filters.query) <= 1) {
    const source = authors[0] ?? (filters.query ? search : archive)
    if (!filters.oldest) return source
    let total: number | undefined
    return async (offset, limit) => {
      total ??= (await source(0, 1)).total
      const size = Math.min(limit, total - offset)
      if (size <= 0) return { items: [], total, nextOffset: null }
      const page = await source(total - offset - size, size)
      return { items: page.items.reverse(), total, nextOffset: offset + size < total ? offset + size : null }
    }
  }

  // Cross-group ranking needs all matching IDs before the first slice.
  async function ranked() {
    const groups: Items[] = []
    if (filters.query) groups.push(await collect(search))
    if (filters.day) groups.push(await byDay(archive, filters.day))
    const people: Items = []
    for (const source of authors) people.push(...await collect(source))
    if (authors.length) groups.push(people)
    return rankGroups(groups, filters.oldest)
  }
  let cache: Items | undefined
  return async (offset, limit) => {
    cache ??= await ranked()
    const end = offset + limit
    return { items: cache.slice(offset, end), total: cache.length, nextOffset: end < cache.length ? end : null }
  }
}
