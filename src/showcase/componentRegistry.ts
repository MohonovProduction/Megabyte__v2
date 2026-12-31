type ComponentState = 'example' | 'embedded' | 'legacy' | 'routeTested'
type RegistryRow = {
  name: string
  state: ComponentState
  detail: string
  anchor?: string
}

const example = (name: string, anchor: string, detail: string): RegistryRow =>
  ({ name, state: 'example', detail, anchor })
const embedded = (name: string, detail: string, anchor?: string): RegistryRow =>
  ({ name, state: 'embedded', detail, anchor })
const legacy = (name: string, detail: string): RegistryRow =>
  ({ name, state: 'legacy', detail })
const routeTested = (name: string, detail: string): RegistryRow =>
  ({ name, state: 'routeTested', detail })

export const registryStates: Record<ComponentState, string> = {
  example: 'Есть пример',
  embedded: 'В составе блока',
  legacy: 'Совместимость · отдельный маршрут',
  routeTested: 'Проверен на маршруте',
}

export const componentRegistry: { id: string; title: string; rows: RegistryRow[] }[] = [
  {
    id: 'atoms',
    title: 'Атомы',
    rows: [
      example('BrandLogo', 'brand-logo-demo', 'Один локальный знак бренда для светлых и тёмных поверхностей.'),
      embedded('MotionSwap', 'Переключение панелей и уважение reduced motion.', 'podcast-rail-demo'),
      example('AppIcon', 'atoms', 'Иконки в интерактивных примерах.'),
      embedded('ControlContent', 'Смена визуального содержимого с одним доступным именем.', 'podcast-button-states'),
      example('BaseButton', 'base-button-demo', 'Действия, ссылки, disabled и busy.'),
      example('BaseChip', 'chip-states', 'Обычное, выбранное и недоступное состояния.'),
      example('AvatarImage', 'avatar-demo', 'Четыре размера, загрузка и резервное изображение.'),
      embedded('DecodedImage', 'Загрузка изображения внутри EditorialCover.', 'podcast-covers'),
      embedded('EditorialCover', 'Базовая рамка и обработка ошибок внутри PodcastCover и редакционных карточек.', 'podcast-covers'),
      example('PodcastCover', 'podcast-covers', 'Кадр 1:1 при загрузке, с изображением и без него.'),
      example('PodcastTimeline', 'podcast-timeline-demo', 'Кастомная шкала с известной и неизвестной длительностью.'),
      example('PodcastPlayButton', 'podcast-button-states', 'Воспроизведение, пауза, отмена загрузки и повтор.'),
      embedded('EditorialInline', 'Редакционный текст внутри ArticleBody.', 'organisms'),
      example('EditorialSkeleton', 'layout', 'Скелетоны в редакционной раскладке.'),
      example('IconButton', 'atoms', 'Круглая кнопка с иконкой для каруселей и плеера.'),
      routeTested('PdfToolbarSkeleton', 'Плейсхолдер панели PDF при загрузке API и модуля; совпадает с размерами контролов.'),
      embedded('PdfSheet', 'Рендер локальной страницы PDF, состояние загрузки и ошибки.', 'pdf-reader-demo'),
      embedded('SocialIcon', 'Фирменные SVG-иконки соцсетей Simple Icons внутри SocialLinks; названия сетей доступны по ссылкам.', 'layout'),
    ],
  },
  {
    id: 'molecules',
    title: 'Молекулы',
    rows: [
      example('DialogSheet', 'dialog-sheet-demo', 'Общий shell диалогов с сохранением фокуса.'),
      embedded('FooterAsciiArt', 'Декоративная маска с общим ASCII-циклом в подвале.', 'layout'),
      example('NotFoundState', 'not-found-demo', 'Общий 404 и неизменная маска ASCII Art.'),
      example('PageStatus', 'dialog-sheet-demo', 'Недоступная или отсутствующая страница.'),
      example('SegmentedControl', 'base-button-demo', 'Взаимоисключающий выбор.'),
      routeTested('ProjectCard', 'Круглая медиа-рамка и ссылка на проект на /about.'),
      example('CatalogFilters', 'catalog-filters', 'Поиск, выбор условий и сортировка статей.'),
      embedded('MultiSelect', 'Выбор авторов и тегов с поиском.', 'catalog-filters'),
      embedded('SearchInput', 'Строка поиска.', 'catalog-filters'),
      embedded('DatePicker', 'Календарь с выбором одного дня.', 'catalog-filters'),
      embedded('FilterPopover', 'Раскрытие полей фильтрации.', 'catalog-filters'),
      embedded('BottomSheet', 'Фильтры и сортировка на телефоне.', 'catalog-filters'),
      example('AnchorHeading', 'anchor-heading-demo', 'Копирование ссылки, видимый фокус и подтверждение.'),
      embedded('ArchiveCard', 'В выдаче историй и архива.', 'archive-section-demo'),
      example('ArticleByline', 'article-body-demo', 'Два автора, аватар и роль.'),
      example('ArticleCard', 'article-card-demo', 'Обычная, компактная, ведущая и текстовая карточки.'),
      embedded('ArticleFigure', 'Изображение и подпись.', 'article-body-demo'),
      embedded('ArticleGallery', 'Два кадра, кнопки и подписи.', 'article-body-demo'),
      example('ContentPagination', 'molecules', 'Интерактивная пагинация и выбор объёма.'),
      example('ContentStatus', 'list-states', 'Загрузка, пустая выдача и ошибка.'),
      example('EditorialList', 'showcase-loading', 'Смена скелетона на контент, пустой ответ и ошибка.'),
      example('EpisodeCard', 'podcast-cards', 'Видимая кнопка и состояния выпуска.'),
      embedded('PodcastChartRow', 'Отдельная кнопка в каждой строке чарта.', 'podcast-chart-demo'),
      example('PdfDownloadButton', 'pdf-reader-demo', 'Скачивание локального PDF и ошибка.'),
      example('PdfReader', 'pdf-reader-demo', 'Один лист, развороты, перелистывание локального файла и ошибка.'),
      example('SeriesCard', 'podcast-cards', 'Обложка, название и описание серии.'),
      embedded('SocialLinks', 'Иконки шапки и текстовые ссылки подвала.', 'layout'),
    ],
  },
  {
    id: 'organisms',
    title: 'Организмы',
    rows: [
      routeTested('LegacyArticleBody', 'Интеграционный тест /publication/:id: безопасное дерево архивной статьи.'),
      example('ArticleBody', 'article-body-demo', 'Заголовок, текст, цитата, изображение и галерея.'),
      routeTested('ArticleContents', 'Интеграционный тест /publication/:id: оглавление и фокус назначения.'),
      example('ArticleRecommendations', 'article-body-demo', 'Рекомендации из изолированного API.'),
      example('AuthorProfile', 'author-profile-demo', 'Адаптивная карточка автора и её каркас загрузки.'),
      example('AuthorPublications', 'author-publications-demo', 'Публикации автора и пагинация.'),
      example('ArchiveSection', 'archive-section-demo', 'Унифицированная выдача с фиксированными данными.'),
      example('FeedSection', 'feed-demo', 'Фильтр рубрики и пагинация.'),
      legacy('HeroSection', 'Старый вид главной /?hero=old; проверяется отдельно.'),
      example('HeroSectionTabs', 'hero-tabs-demo', 'Основной экран: статьи, истории, подкасты.'),
      example('LatestPaper', 'paper-section-demo', 'Карточка, загрузка, ошибка и повтор.'),
      routeTested('NewtoneHero', 'Главная: журнал NewTone и отдельная адаптивная пагинация остальных выпусков.'),
      routeTested('NewtoneModel', 'Главная: отложенная загрузка 3D, вращение и резервная обложка.'),
      example('PaperSection', 'paper-section-demo', 'Архив печатных выпусков.'),
      example('PodcastChart', 'podcast-chart-demo', 'Чарт, строки и шкала на демонстрационных данных.'),
      example('PodcastRail', 'podcast-rail-demo', 'Свежие выпуски и серии.'),
      embedded('PodcastReleases', 'Релизы, карточка, шкала и управление.', 'podcast-rail-demo'),
    ],
  },
  {
    id: 'layout',
    title: 'Layout',
    rows: [
      example('CookieBanner', 'cookie-notice-demo', 'Унифицированное уведомление, ссылка и подтверждение.'),
      example('MobileMenu', 'mobile-menu-demo', 'Открытие, закрытие, Escape и фокус.'),
      example('PodcastPlayer', 'podcast-player-demo', 'Мини-плеер с тем же треком, что у чарта.'),
      example('LatestReleaseHero', 'section-intro-demo', 'Обложка со слоями, последнее издание и состояния загрузки.'),
      example('SiteFooter', 'layout', 'Просмотр каркаса без переходов.'),
      example('SiteHeader', 'site-header-demo', 'Шапка и интерактивный поиск.'),
    ],
  },
]
