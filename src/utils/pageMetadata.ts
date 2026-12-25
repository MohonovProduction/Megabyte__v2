import { metadata, type PageInfo } from './seo'

const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
const base = new URL(import.meta.env.BASE_URL, canonical?.href || location.origin).href
const find = (key: string) => document.querySelector<HTMLMetaElement>(
  key.startsWith('og:') ? `meta[property="${key}"]` : `meta[name="${key}"]`,
)
const og = find('og:image')?.content || ''
const twitter = find('twitter:image')?.content || og

export function updateMetadata(path: string, info?: PageInfo) {
  const { title, ...tags } = metadata(path.replace(/^\/+|\/+$/g, ''), base, og, twitter, info)
  document.title = title
  if (canonical) canonical.href = tags['og:url']
  for (const [key, value] of Object.entries(tags)) {
    const tag = find(key)
    if (tag) tag.content = value
  }
}
