export type CatalogFilters = { query: string; authors: string[]; tags: string[]; day: string; oldest: boolean }
export type FilterOption = { id: string; name: string; avatar?: string }
export const emptyFilters = (): CatalogFilters => ({ query: '', authors: [], tags: [], day: '', oldest: false })

export function rankGroups<T extends { id: number; publishedAt: string }>(groups: T[][], oldest: boolean) {
  const matches = new Map<number, { item: T; score: number }>()
  for (const group of groups) {
    const seen = new Set<number>()
    for (const item of group) {
      if (seen.has(item.id)) continue
      seen.add(item.id)
      matches.set(item.id, { item, score: (matches.get(item.id)?.score ?? 0) + 1 })
    }
  }
  return [...matches.values()].sort((a,b) => b.score - a.score ||
    (oldest ? 1 : -1) * (Date.parse(a.item.publishedAt) - Date.parse(b.item.publishedAt) || a.item.id - b.item.id)
  ).map(match => match.item)
}

export function calendarDays(year: number, month: number) {
  const start = (new Date(year, month, 1).getDay() + 6) % 7
  const days = new Date(year, month + 1, 0).getDate()
  return Array.from({ length: start + days }, (_, i) => i < start ? '' :
    [year, month + 1, i - start + 1].map(n => String(n).padStart(2, '0')).join('-'))
}
