import type { ContentPage } from '@/api/content'
import type { Episode, Story } from '@/types/content'

const media = 'https://storage.yandexcloud.net/megabyte-media'
const zeroBit = `${media}/images/podcasts/covers/%D0%BD%D1%83%D0%BB%D0%B5%D0%B2%D0%BE%D0%B9_%D1%8C%D0%B8%D1%82.jpg`
const humanities = `${media}/images/podcasts/covers/%D0%B3%D1%83%D0%BC%D0%B0%D0%BD%D0%B8%D1%82%D0%B0%D1%80%D0%BD%D0%BE.jpg`

const episodes: Episode[] = [
  { id: 202, title: 'Нулевой бит: о голосе', series: 'Нулевой бит', date: '2026-06-29', cover: zeroBit, source: `${media}/audio/podcasts/zero_bit/Nulevoy%20beat_seria%202.mp3` },
  ...[4, 3, 2, 1].map((number, index) => ({
    id: 204 + number,
    title: `Гуманитарно! | ${number} выпуск`,
    series: 'Гуманитарно!',
    date: ['2026-06-27', '2026-06-10', '2026-05-28', '2026-05-21'][index]!,
    cover: humanities,
    source: `${media}/audio/podcasts/gumanitarno/Gumanitarno_seria_${number}.mp3`,
  })),
  { id: 204, title: 'Экопрошивка | Выпуск 2', series: 'Экопрошивка', date: '2026-04-27', cover: `${media}/images/podcasts/covers/%D1%8D%D0%BA%D0%BE%D0%BF%D1%80%D0%BE%D1%88%D0%B8%D0%B2%D0%BA%D0%B0.jpg`, source: `${media}/audio/podcasts/ekoproshivka/Ecology_seria%202.MP3` },
]

const stories: Story[] = [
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

export const fetchEpisodes = (offset: number) => mockPage(episodes, offset, 3)
export const fetchStories = (offset: number, limit: number) => mockPage(stories, offset, limit)
