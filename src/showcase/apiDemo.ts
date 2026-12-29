import { apiClient } from '@/api/client'
import paperCover from './paper-cover.svg?no-inline'
import { demoSeries } from './podcastFixtures'
import type { Story } from '@/types/content'

const localAsset = (path: string) => new URL(path, window.location.href).href
export const demoArticles = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  title: ['Как создаётся студенческая газета', 'Архив редакционных фотографий', 'Голоса города', 'Наука в аудитории'][i % 4] + (i >= 4 ? ` · ${i + 1}` : ''),
  description: 'Демонстрационное описание материала редакции.',
  published_date: '2026-12-01',
  topic: ['science', 'daily', 'entertainment', 'study'][i % 4],
  cover: i % 3 === 0 ? undefined : localAsset(paperCover),
}))
export const demoPapers = Array.from({ length: 8 }, (_, i) => ({
  id: i + 1, title: `Демонстрационный выпуск № ${i + 1}`, date: '2026-12-01', cover: localAsset(paperCover),
}))
export const demoStories: Story[] = demoArticles.slice(0, 4).map((article, index) => ({
  title: article.title, href: ['#archive-section-demo', '#feed-demo', '#paper-section-demo', '#author-profile-demo'][index], image: article.cover, description: article.description,
}))

// Installed only by showcase/main.ts. No API requests, analytics, or remotely
// hosted media are used by the mock. Unexpected endpoints reject instead of
// silently falling through to the production API.
export function installShowcaseApi() {
  apiClient.defaults.adapter = async config => {
    const path = config.url ?? ''
    const offset = Number(config.params?.offset ?? 0)
    const limit = Number(config.params?.limit ?? 4)
    function page<T>(items: T[]) {
      return { results: items.slice(offset, offset + limit), count: items.length, next: offset + limit < items.length ? 'fixture:next' : null }
    }
    let data: unknown
    if (path === '/api/catalog/') {
      const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
      const topics = body?.topic ?? {}
      const search = String(body?.search ?? '').toLocaleLowerCase()
      data = page(demoArticles.filter(article => (topics[article.topic] ?? true) && article.title.toLocaleLowerCase().includes(search)))
    } else if (path === '/api/catalog/banners/') data = page(demoArticles)
    else if (/^\/api\/catalog\/articles\/\d+\/recommended\/$/.test(path)) data = demoArticles.slice(0, 3)
    else if (/^\/api\/authors\/\d+\/articles\/$/.test(path)) data = page(demoArticles)
    else if (/^\/api\/authors\/\d+$/.test(path)) data = { id: 1, name: 'Редактор Анна', role: 'Редактор', avatar: localAsset(paperCover), socials: [] }
    else if (/^\/api\/papers\/(newspaper|newton)\/$/.test(path)) data = page(demoPapers)
    else if (path === '/api/podcasts/') data = page([{ ...demoSeries, cover: localAsset(paperCover) }])
    else throw new Error(`No showcase fixture for ${path}`)
    return { data, status: 200, statusText: 'OK', headers: {}, config }
  }
}
