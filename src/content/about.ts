interface AboutProject {
  title: string
  description: string
  href?: string
}

export const about = {
  lead: '«Мегабайт» — молодёжное медиа Университета ИТМО. Рассказываем о науке, учёбе и жизни Петербурга.',
  formats: [
    { title: 'Публикации', to: '/' },
    { title: 'Газета и NewTone', to: '/newspapers' },
    { title: 'Подкасты', to: '/podcasts' },
    { title: 'Большие истории', to: '/stories' },
  ] as readonly { title: string; to: string; description?: string }[],
  team: '' as string,
  projects: [] as readonly AboutProject[],
  contacts: {
    email: 'news@mbradio.ru',
    phone: '+7 (812) 480-03-10',
    phoneHref: 'tel:+78124800310',
    address: 'Кронверкский проспект, 49, аудитория 1403',
  },
}
