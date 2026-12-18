import type { ContentPage } from '@/api/content'
import type { Story } from '@/types/content'

export const stories: readonly Story[] = [
  { href: 'https://story.mbradio.ru/waacking', image: 'https://static.tildacdn.com/tila6563-6237-4563-a337-633239333039/-/resize/640x/2_1.png', title: 'Waacking. История танцевального движения' },
  { href: 'https://story.mbradio.ru/windows_xp', image: 'https://static.tildacdn.com/tild6230-3737-4033-b831-646433646466/-/resize/640x/xp1.png', title: 'Windows XP: 25 лет легенде' },
  { href: 'https://story.mbradio.ru/withoutspecialeffects', image: 'https://static.tildacdn.com/tild3136-6531-4263-b534-313966363834/-/resize/640x/_1.png', title: 'Без спецэффектов' },
  { href: 'https://story.mbradio.ru/ifs_the_city', image: 'https://static.tildacdn.com/tild3636-3064-4931-b437-616437373436/-/resize/640x/_IFS_.jpg', title: 'IFS: THE CITY' },
  { href: 'https://story.mbradio.ru/blockade-echo', image: 'https://static.tildacdn.com/tild3236-3037-4139-b731-393534383839/-/resize/640x/_2.png', title: 'Блокадное эхо ИТМО' },
  { href: 'https://story.mbradio.ru/ok-ai', image: 'https://static.tildacdn.com/tild6134-3536-4565-b035-623564663437/-/resize/640x/Frame_239.png', title: 'Окей, ИИ' },
  { href: 'https://story.mbradio.ru/litmo', image: 'https://static.tildacdn.com/tild3335-6631-4938-b337-663235633835/-/resize/640x/___1945.jpg', title: 'ИТМО — ГОРОДУ' },
  { href: 'https://story.mbradio.ru/emotions', image: 'https://static.tildacdn.com/tild3633-6635-4330-b137-613064633463/-/resize/640x/photo.png', title: 'Эмоции' },
  { href: 'https://story.mbradio.ru/relationships', image: 'https://static.tildacdn.com/tild3230-3064-4266-b836-353666326365/-/resize/640x/_4.jpg', title: 'Обратная сторона любви' },
  { href: 'https://story.mbradio.ru/izora-pipe-plant', image: 'https://static.tildacdn.com/tild6230-3031-4533-b430-616463316134/-/resize/640x/T_Shamik38.jpg', title: 'Слябы, печи, пресс... труба' },
]

export async function mockPage<T>(items: readonly T[], offset: number, limit: number): Promise<ContentPage<T>> {
  const next = offset + limit
  return { items: items.slice(offset, next), total: items.length, nextOffset: next < items.length ? next : null }
}

export const fetchStories = (offset: number, limit: number) => mockPage(stories, offset, limit)
