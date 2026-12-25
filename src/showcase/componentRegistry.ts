type ComponentState = 'example' | 'embedded' | 'queued' | 'unused'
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
const queued = (name: string, detail: string): RegistryRow =>
  ({ name, state: 'queued', detail })

export const registryStates: Record<ComponentState, string> = {
  example: 'Есть пример',
  embedded: 'В составе блока',
  queued: 'В очереди',
  unused: 'Не используется на сайте',
}

export const componentRegistry: { id: string; title: string; rows: RegistryRow[] }[] = [
  {
    id: 'atoms',
    title: 'Атомы',
    rows: [
      example('AppIcon', 'atoms', 'Иконки в интерактивных примерах.'),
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
      embedded('PdfSheet', 'В будущем примере PdfReader, не отдельная плитка.'),
      embedded('SocialIcon', 'Иконки внутри SocialLinks и подвала.', 'layout'),
    ],
  },
  {
    id: 'molecules',
    title: 'Молекулы',
    rows: [
      example('DialogSheet', 'dialog-sheet-demo', 'Общий shell диалогов с сохранением фокуса.'),
      example('PageStatus', 'dialog-sheet-demo', 'Недоступная или отсутствующая страница.'),
      example('SegmentedControl', 'base-button-demo', 'Взаимоисключающий выбор.'),
      example('CatalogFilters', 'catalog-filters', 'Поиск, выбор условий и сортировка статей.'),
      embedded('MultiSelect', 'Выбор авторов и тегов с поиском.', 'catalog-filters'),
      embedded('SearchInput', 'Строка поиска.', 'catalog-filters'),
      embedded('DatePicker', 'Календарь с выбором одного дня.', 'catalog-filters'),
      embedded('FilterPopover', 'Раскрытие полей фильтрации.', 'catalog-filters'),
      embedded('BottomSheet', 'Фильтры и сортировка на телефоне.', 'catalog-filters'),
      example('AnchorHeading', 'anchor-heading-demo', 'Копирование ссылки, видимый фокус и подтверждение.'),
      queued('ArchiveCard', 'Пакет карточек и выдачи.'),
      queued('ArticleByline', 'Пакет статьи: один и несколько авторов.'),
      example('ArticleCard', 'article-card-demo', 'Обычная, компактная, ведущая и текстовая карточки.'),
      embedded('ArticleFigure', 'В будущем примере ArticleBody с изображением.'),
      embedded('ArticleGallery', 'В будущем примере ArticleBody с галереей.'),
      example('ContentPagination', 'molecules', 'Интерактивная пагинация и выбор объёма.'),
      example('ContentStatus', 'list-states', 'Загрузка, пустая выдача и ошибка.'),
      example('EditorialList', 'showcase-loading', 'Смена скелетона на контент, пустой ответ и ошибка.'),
      example('EpisodeCard', 'podcast-cards', 'Видимая кнопка и состояния выпуска.'),
      embedded('PodcastChartRow', 'Отдельная кнопка в каждой строке чарта.', 'podcast-chart-demo'),
      queued('PdfDownloadButton', 'Скачивание оригинала; обычное состояние, ожидание и повтор при ошибке.'),
      queued('PdfReader', 'Пакет печатных выпусков.'),
      example('SeriesCard', 'podcast-cards', 'Обложка, название и описание серии.'),
      embedded('SocialLinks', 'Ссылки подвала.', 'layout'),
    ],
  },
  {
    id: 'organisms',
    title: 'Организмы',
    rows: [
      example('ArticleBody', 'organisms', 'Заголовок, текст и цитата.'),
      queued('ArticleContents', 'Пакет статьи: навигация и состояния оглавления.'),
      queued('ArticleRecommendations', 'Пакет статьи: независимая выдача рекомендаций.'),
      queued('AuthorPublications', 'Пакет выдачи: публикации автора и пагинация.'),
      queued('ArchiveSection', 'Пакет выдачи: серии, печатные выпуски и истории.'),
      queued('FeedSection', 'Пакет выдачи: фильтр рубрики и лента.'),
      queued('HeroSection', 'В витрине пока есть раскладка; сам блок в очереди.'),
      embedded('LatestPaper', 'В будущем примере HeroSection.'),
      queued('PaperSection', 'Пакет печатных выпусков и выдачи.'),
      example('PodcastChart', 'podcast-chart-demo', 'Чарт, строки и шкала на демонстрационных данных.'),
      queued('PodcastRail', 'Вкладки «Свежие выпуски» и «Серии» появятся отдельным примером.'),
    ],
  },
  {
    id: 'layout',
    title: 'Layout',
    rows: [
      queued('MobileMenu', 'Пакет навигации: мобильное меню.'),
      example('PodcastPlayer', 'podcast-player-demo', 'Мини-плеер с тем же треком, что у чарта.'),
      example('LatestReleaseHero', 'section-intro-demo', 'Обложка со слоями, последнее издание и состояния загрузки.'),
      example('SiteFooter', 'layout', 'Просмотр каркаса без переходов.'),
      queued('SiteHeader', 'Пакет навигации: шапка и поиск.'),
    ],
  },
]
