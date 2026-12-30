export const sections: Record<string, [string, string]> = {
    '': ['Многоформатное молодёжное СМИ о науке, культуре и жизни в Петербурге', 'Рассказываем о науке, учёбе и жизни Петербурга. Читайте статьи и большие истории, слушайте подкасты и листайте печатные выпуски «Мегабайта».'],
    articles: ['Статьи', 'Читайте статьи «Мегабайта» о науке, учёбе и жизни Петербурга. Ищите материалы по ключевым словам, авторам и дате.'],
    podcasts: ['Подкасты', 'Слушайте подкасты «Мегабайта». Выбирайте серию и находите новые выпуски.'],
    newspapers: ['На бумаге', 'Читайте газету «Мегабайт» и журнал NewTone.'],
    'paper-materials': ['На бумаге', 'Читайте газету «Мегабайт» и журнал NewTone.'],
    'paper-materials/newspaper': ['Газета', 'Читайте номера газеты «Мегабайт».'],
    'paper-materials/newtone': ['Журнал NewTone', 'Читайте номера журнала NewTone.'],
    stories: ['Большие истории', 'Большие истории и мультимедийные спецпроекты редакции «Мегабайта».'],
    about: ['О нас', 'Знакомьтесь с редакцией «Мегабайта».'],
    legal: ['Правовая информация', 'Сведения об учредителе, редакции, регистрации СМИ и использовании cookie на сайте «Мегабайта».'],
    'topics/study': ['Учёба', 'Статьи «Мегабайта» об образовании и учёбе в ИТМО.'],
    'topics/science': ['Наука', 'Статьи «Мегабайта» о науке, исследованиях и технологиях.'],
    'topics/daily': ['Будни', 'Истории «Мегабайта» о повседневной жизни Петербурга.'],
    'topics/entertainment': ['Досуг', 'Материалы «Мегабайта» о культуре и досуге в Петербурге.'],
}

export type PageInfo = { title?: string; description?: string; cover?: string; notFound?: boolean }

export function metadata(path: string, base: string, og: string, twitter: string, info?: PageInfo) {
    const section = Object.hasOwn(sections, path) ? sections[path] : undefined
    const name = info?.title || section?.[0]
    const title = name ? name + (path ? ' — Мегабайт' : '') : 'Мегабайт Медиа'
    const description = info?.description?.trim() || section?.[1] || sections[''][1]
    const url = new URL(path ? path + (section ? '/' : '') : '', base).href
    const image = info?.cover || og
    const alt = info?.cover ? title : 'Многоформатное молодёжное СМИ о науке, культуре и жизни в Петербурге'
    return {
        title, description,
        'og:title': title, 'og:description': description, 'og:url': url,
        'og:site_name': 'Мегабайт', 'og:locale': 'ru_RU',
        'og:type': path.startsWith('publication/') && !info?.notFound ? 'article' : 'website',
        'og:image': image, 'og:image:alt': alt,
        'twitter:card': info?.cover || !twitter.endsWith('512x512.png') ? 'summary_large_image' : 'summary',
        'twitter:title': title, 'twitter:description': description,
        'twitter:image': info?.cover || twitter, 'twitter:image:alt': alt,
    }
}
