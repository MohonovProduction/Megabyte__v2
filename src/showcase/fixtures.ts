import type { ArticleBlock } from '@/types/article'

export const sections = [
  { id: 'atoms', title: 'Атомы', description: 'Базовые элементы и простые состояния.' },
  { id: 'molecules', title: 'Молекулы', description: 'Переиспользуемые сочетания нескольких элементов.' },
  { id: 'organisms', title: 'Организмы', description: 'Цельные редакционные блоки на демонстрационных данных.' },
  { id: 'layout', title: 'Layout', description: 'Общий каркас и раскладки, не копии маршрутов.' },
  { id: 'motion', title: 'Motion', description: 'Сравнение пружин Apple-inspired, без платных инструментов.' },
  { id: 'tokens', title: 'Дизайн-токены', description: 'Значения берутся из действующего CSS и обновляются при изменении ширины.' },
] as const

export const chipStates = [
  { id: 'default', label: 'Обычное', active: false, disabled: false },
  { id: 'selected', label: 'Выбрано', active: true, disabled: false },
  { id: 'disabled', label: 'Недоступно', active: false, disabled: true },
] as const

export const listStates = [
  { id: 'loading', label: 'Загрузка', loading: true, error: false, empty: false },
  { id: 'empty', label: 'Нет материалов', loading: false, error: false, empty: true },
  { id: 'error', label: 'Ошибка', loading: false, error: true, empty: false },
] as const

export const sampleArticle: ArticleBlock[] = [
  { kind: 'heading', level: 3, text: 'Один день в «Мегабайте»' },
  { kind: 'paragraph', text: 'Утром обсуждаем темы, а после обеда собираем первый выпуск. В <strong>редакции</strong> проверяем &quot;ёлочки&quot; и не меняем <code>"текст в коде"</code>.' },
  { kind: 'quote', text: 'Сначала история, потом формат.', caption: 'Демонстрационная цитата' },
]
