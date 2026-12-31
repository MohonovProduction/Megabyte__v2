import scienceMediaImage from '@/assets/projects/sciencemedia-ai.webp'
import schoolImage from '@/assets/projects/mbschool.webp'
import kinoImage from '@/assets/projects/itmo-kino.webp'
import modulImage from '@/assets/projects/modul.webp'
import megahouseImage from '@/assets/projects/megahouse.webp'

export interface AboutProject {
  title: string
  description: string
  href?: string
  media: { type: 'image'; src: string }
}

export const about = {
  lead: '«Мегабайт» — молодёжное медиа Университета ИТМО. Рассказываем о науке, учёбе и жизни Петербурга.',
  work: 'Делаем репортажи о жизни университета и города, говорим с исследователями и объясняем, как работают новые технологии. Проводим ScienceMedia — форум о научной журналистике.',
  formats: [
    { title: 'Публикации', to: '/', description: 'Материалы о науке, учёбе, студенческой жизни и Петербурге.' },
    { title: 'Газета и NewTone', to: '/paper-materials', description: 'Печатные выпуски: газета «Мегабайт» и научно-популярный журнал NewTone.' },
    { title: 'Подкасты', to: '/podcasts', description: 'Аудиосерии редакции: новые выпуски и предыдущие эпизоды.' },
    { title: 'Большие истории', to: '/stories', description: 'Мультимедийные спецпроекты редакции.' },
  ] as readonly { title: string; to: string; description?: string }[],
  team: 'Над «Мегабайтом» работают студенты: авторы и редакторы, фотографы, видеографы, иллюстраторы, дизайнеры и специалисты по моушен-дизайну. В команде также есть подкастеры и ведущие, светорежиссёры, диджеи и команда соцсетей.',
  teamLeads: [
    { name: 'Алексей Итин', role: 'Главный редактор', portrait: 'https://megabyte-media.storage.yandexcloud.net/images/general/itin.png' },
    { name: 'Анна Мясникова', role: 'Заместитель главного редактора', portrait: 'https://student.itmo.ru/api/files/uploads/image/019fd1f2-8b92-7e01-b5c2-9fe9213ca502.jpg' },
    { name: 'Полина Харисова', role: 'Выпускающий редактор журнала NewTone', portrait: 'https://storage.yandexcloud.net/megabyte-media/images/users/profile/X7a84xGWdig.jpg' },
    { name: 'Денис Храбрый', role: 'Руководитель видеонаправления', portrait: 'https://storage.yandexcloud.net/megabyte-media/images/users/profile/531A0365.jpg' },
    { name: 'Мария Чудина', role: 'Руководитель фотонаправления', portrait: 'https://storage.yandexcloud.net/megabyte-media/images/users/profile/1-3.jpg' },
  ],
  projects: [
    {
      title: 'ScienceMedia AI',
      media: { type: 'image', src: scienceMediaImage },
      description: 'Медиахакатон об искусственном интеллекте в медиа. Участники знакомятся с генеративными инструментами и принципами их этичного использования, а затем в командах делают мультимедийные материалы с помощью ИИ.',
      href: 'https://ai.mbradio.ru/',
    },
    {
      title: 'Медиашкола «Мегабайт» (MBschool)',
      media: { type: 'image', src: schoolImage },
      description: 'Образовательный проект, где студенты пробуют себя в медиа на практике. В школе учатся писать для сайта, газеты и журнала, заниматься дизайном и анимацией, снимать видео и работать со светом, записывать подкасты, держаться в кадре, вести соцсети и осваивать диджеинг.',
      href: 'https://story.mbradio.ru/education',
    },
    // Source: https://student.itmo.ru/ru/student_life/organization/megabyte (Projects).
    {
      title: 'ИТМО КИНО',
      media: { type: 'image', src: kinoImage },
      description: 'Участники объединяются в съёмочные команды и создают короткометражные фильмы: пишут сценарии, подбирают актёров и локации, снимают и монтируют.',
    },
    {
      title: 'Модуль',
      media: { type: 'image', src: modulImage },
      description: 'Музыкальная вечеринка сообщества ИТМО, ранее известная как ITMOTION. Дважды в год объединяет разные музыкальные жанры и приглашённых исполнителей.',
    },
    {
      title: 'Megahouse',
      media: { type: 'image', src: megahouseImage },
      description: 'Музыкальный проект «Мегабайта» и СЕАНСА: съёмка диджей-сетов, трансляций и джемов с резидентами и гостями на городских площадках.',
    },
  ] as readonly AboutProject[],
}
