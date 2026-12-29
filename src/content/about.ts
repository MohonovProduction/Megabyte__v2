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

export const mediaRegistration = {
  number: 'ЭЛ № ФС 77-61140',
  date: '30 марта 2015 года',
  dateISO: '2015-03-30',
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
  contacts: {
    email: 'news@mbradio.ru',
    phone: '+7 (812) 480-03-10',
    phoneHref: 'tel:+78124800310',
    address: 'Кронверкский проспект, 49, аудитория 1403',
  },
  official: {
    editor: 'Алексей Леонидович Итин',
    founder: 'Университет ИТМО',
    address: '197101, Россия, Санкт-Петербург, Кронверкский проспект, 49',
    ageRating: '18+',
  },
}

/** Verbatim notice from the official section of the current production website.
 * The v2 preview does not load Yandex Metrica; do not activate it here. */
export const productionCookieNotice = {
  source: 'https://mbradio.ru/about?tab=official',
  title: 'Использование Яндекс Метрики',
  paragraphs: [
    'Этот сайт использует сервис веб-аналитики Яндекс Метрика, предоставляемый компанией ООО «ЯНДЕКС», 119021, Россия, Москва, ул. Л. Толстого, 16 (далее — Яндекс).',
    'Сервис Яндекс Метрика использует технологию «cookie» — небольшие текстовые файлы, размещаемые на компьютере пользователей с целью анализа их пользовательской активности.',
    'Собранная при помощи cookie информация не может идентифицировать вас, однако может помочь нам улучшить работу нашего сайта. Информация об использовании вами данного сайта, собранная при помощи cookie, будет передаваться Яндексу и храниться на сервере Яндекса в ЕС и Российской Федерации. Яндекс будет обрабатывать эту информацию для оценки использования вами сайта, составления для нас отчетов о деятельности нашего сайта, и предоставления других услуг. Яндекс обрабатывает эту информацию в порядке, установленном в условиях использования сервиса Яндекс Метрика.',
  ],
  optOutBefore: 'Вы можете отказаться от использования cookies, выбрав соответствующие настройки в браузере. Также вы можете использовать',
  optOutUrl: 'https://yandex.ru/support/metrika/general/opt-out.html',
  optOutAfter: '. Однако это может повлиять на работу некоторых функций сайта.',
  final: 'Используя этот сайт, вы соглашаетесь на обработку данных о вас Яндексом в порядке и целях, указанных выше.',
}
