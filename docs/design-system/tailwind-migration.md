# Миграция Megabyte v2 на Tailwind CSS 4

База: `50632bf3bfc732e538e9ee79a8b1a680f6a02866` (`refactor`), CI [51874110095](https://github.com/MohonovProduction/Megabyte__v2/actions/runs/51874110095) — success. Simple Icons для фирменных иконок соцсетей сохранены. Ветка main не меняется.

## Этап 0. Baseline

- 59 компонентов, 162 центральных токена, 40 документированных исключений в DS scanner, 0 незадекларированных/неиспользуемых центральных токенов.
- 41 unit, 74 Chromium desktop/mobile — зелёный baseline CI.
- Повторены 6 route/showcase проверок (Chromium, 15 маршрутов на desktop и mobile); сняты локальные baseline screenshots.
- Production CSS: 22 файла, 87 309 B / 21 050 B gzip суммарно; initial index CSS 58 444 B / 11 186 B gzip. Это размер артефактов, а не фактическая сеть первого маршрута.
- Tailwind v4 требует современных браузеров; официальные минимумы: Chrome 111, Safari 16.4, Firefox 128. Фактической аналитики аудитории нет; совместимость Safari/Firefox подлежит отдельной проверке. Исходная дизайн-система уже использует modern CSS. Не добавляем Preflight до отдельной миграции baseline/reset.

## Контракт

Один источник значений — существующие tokens.css, tokens.semantic.css и tokens.components.css. Tailwind создаёт утилиты поверх этого источника без копирования чисел/цветов. Во время сосуществования используется prefix tw, отдельные source scopes приложения/витрины. Значения из API, CSS/JS измерения и сложная геометрия остаются локальными переменными/стилями. Простые статические классы раскладки переводятся в template; не менять DOM hooks, ARIA, семантику компонентов, breakpoints, состояния загрузки и reduced-motion. Не использовать непредусмотренные palette, spacing, arbitrary values или !important для решения каскада.

## План

1. Устранить подтверждённые лишние селекторы и конфликт владельцев.
2. Упорядочить типографику, токены и контроль источников.
3. Подключить Tailwind/Vite, сделать пилот основных контролов с регрессиями.
4. Перенести простую геометрию UI-примитивов.
5. Перенести компоненты и композиции header/footer, cards, list/status.
6. Перенести простые композиционные стили страниц, сохранив собственные доменные CSS.
7. Осознанно сохранить сложные reader/PDF/motion/scroll/media и локализовать их.
8. Проверить bundle, showcase, сценарии и документировать итог. Не смешивать с отдельными backend-изменениями.

Каждый этап — отдельный коммит, с проверками design-system, typecheck, lint, unit, browser и сборками. GitHub Actions завершает проверку общего HEAD. Не делать merge/deploy автоматически.

### Этап 1 — очистка

Удалены недостижимые story-pair, старые соседние subsection, nav--primary icon и неверный direct-child reader hero selector. featured-grid вынесен в витрину. ArticleByline теперь владеет всеми своими стилями, сохранив фактический display:flex и gap:12px; добавлен тест. Все 41 unit, static gates и 6 route/showcase tests прошли, при сравнении 36 снимков с baseline нет различий пикселей более 4 уровней из 255.

### Этап 2 — единая типографика, роли и структура

Сгенерированные Vite typography rules (11) переведены в статический typography.css без изменения значений, dependency typography удалена; main.css и responsive.css устранены как промежуточный импорт/чужой владелец, адаптивность рядом с layout. Добавлена semantic role text-accent с тем же scoped resolution; очевидные прямые цветовые обращения переведены в существующие роли. 960px breakpoint больше не имеет дробной щели. 41 unit, 28 browser и 36 снимков без визуальных различий (>4 из 255).

### Этап 3 — Tailwind 4.3.5 и пилот

Подключены tailwindcss и @tailwindcss/vite 4.3.5. App и showcase имеют отдельные source scopes, prefix tw и не подключают Preflight; foundation находится в base layer, legacy overrides остаются unlayered до миграции владельца. Тема — @theme inline с явными ролями и проверкой всех статических utility-классов, запретом произвольных/неизвестных значений и тестом динамического accent. Пилот BaseButton, BaseChip, SearchInput, CatalogFilters. 30 браузерных regression/route tests, 2 новых проверки utility, обе сборки успешны. 36 снимков: 28 без различий (>4 из 255), максимальная доля различий 0,17%, визуально проверена витрина; средняя 0,023%. CSS всей сборки 85 914 B / 21 041 B gzip против исходных 87 309 B / 21 050 B.

### Этап 4 — UI-примитивы

IconButton, AppIcon, SocialIcon (Simple Icons сохранены), AvatarImage, PodcastPlayButton, PodcastTimeline, DatePicker, MultiSelect, FilterPopover и SegmentedControl переведены на статические prefixed utilities. Сложные формы календаря, геометрия шкалы, popover placement и состояния оставлены scoped. 43 unit, 40 браузерных тестов; 36 baseline screenshots: те же незначительные отличия, что на пилоте (0,023% mean, 0,17% max).

### Этап 5 — общие композиции

Header и footer применяют token utilities; остаток header-specific styles выделен в header.css, footer владеет дочерними ссылками/фокусом. Сетки, списки, состояния выдачи, карточки и рамки обложек переведены на общие утилиты, semantic хуки и сложные paper/media/transition правила сохранены. 43 unit, 50 целевых браузерных тестов; 36 снимков с теми же минимальными отличиями пилота.

### Этап 6 — композиции страниц

Home, Article/Story/Topic, Author, About, Podcasts и Newspaper переведены на общие utilities секций, сеток, отступов и размеров. Сохранены вложенные scoped overrides заголовков печатного каталога. Контент About не изменён. 43 unit, static gates и 36 browser regression tests, после восстановления контекстного правила заголовков повторены ещё 6 route/showcase tests. 36 снимков: 28 exact, 0,023% mean / 0,17% max (тот же diff, что на пилоте).

### Этап 7 — сложные области CSS и границы владения

Reader page/article, статическая раскладка PDF reader/toolbar/spreads и mini-player используют общие utilities; алгоритмы просмотра, загрузки, перелистывания, reduced motion и управления плеером не менялись. Устранён конфликт имён spacing/container, который мог ограничить ширину About до высоты reader; alias высоты называется reader-min-height, ширины — reader. Тест PDF showcase ждёт реальные листы внутри готового reader, а не временный preview узел, устраняя гонку загрузки.

`catalog.css` удалён: `editorial-controls.css` отвечает за общие переключатели, пагинацию, print pairs и контекстные editorial overrides; `podcasts.css` за каталог серий и chart; `reader-controls.css` за обложку выпуска, PDF fallback и TOC; `player.css` за fixed/inline player, responsive layout, safe-area и его переходы. Mobile menu перенесён из motion.css в header.css. Сохранены точные исключения literal allowlist с новыми путями, не добавлены blanket exemptions.

Проверено: 43 unit, 76 Chromium desktop/mobile, обе production/showcase сборки, lint/typecheck/scanner без ошибок; 36 снимков дают ровно тот же diff, что на этапе 3.

### Этап 8 — итог и правила дальнейшего развития

Разведены все имена container/spacing aliases, чтобы не повторить коллизию ширины/высоты; unit contract проверяет их пересечение. Обновлён [контракт токенов](./tokens.md). Повторная чистая установка по package-lock прошла.

**Результаты относительно базы 50632bf:**

| Метрика | До | После миграции |
| --- | ---: | ---: |
| Компоненты в реестре | 59 | 59 |
| Центральные токены | 162 | 163 |
| Необъявленные/неиспользуемые центральные токены | 0 | 0 |
| Недокументированные literal exceptions | 0 | 0 |
| Unit tests | 41 | 43 |
| Browser tests (Chromium, desktop + mobile) | 74 | 76 |
| Все CSS-файлы production | 22 | 19 |
| Сумма CSS production, B | 87 309 | 83 788 |
| Сумма CSS production, gzip B | 21 050 | 20 202 |
| Initial index CSS, B | 58 444 | 60 601 |
| Initial index CSS, gzip B | 11 186 | 12 059 |

Tailwind utilities используются в 34 из 59 компонентов и 47 из 81 Vue-файла, включая страницы и showcase. Суммарный CSS уменьшился примерно на 4% (включая gzip); начальный index CSS вырос на 3,7% raw / 7,8% gzip. Это размер файлов сборки, не доказательство ускорения загрузки: цель рефакторинга — единый контракт и сопровождаемость.

**Визуальная проверка:** одинаковые 36 fixture screenshots (15 маршрутов × desktop/mobile, витрина 3 ширины × 2 browser projects), сравнение по доле пикселей с разницей более 4 уровней из 255 по любому каналу. 28 без отличий, 8 с незначительными отличиями, средняя 0,023%, максимум 0,170%; визуальный diff не вырос относительно пилота. Все интерактивные сценарии Chromium прошли, включая PDF, восстановление фокуса, поиск, темы, Simple Icons и showcase. Safari/Firefox и производительность на реальных устройствах не проверены; это отдельный acceptance gate перед публикацией.

**Не переносить механически:** native dialog/TOC, стили редакционного rich content, сложные медиакомпоненты, 3D анимации, PDF page geometry, responsive safe-area и runtime CSS variables. Они остаются в доменном или scoped CSS, где такая реализация проще и безопаснее. Общие layout и визуальные роли — utilities; повторяющийся UI — компоненты; центральные значения — tokens*.css. Сохраняем семантические хуки и доступность.

Никаких изменений main, автоматического merge/deploy или смены API. Нерешённые backend-зависимости frontend (фильтрация тегов #10, storage Range/CORS для PDF #17) сохраняются отдельно.

После финальной проверки aliases: все 43 unit, scanner/typecheck/lint и обе сборки повторно прошли. Содержимое каждого CSS-артефакта app и showcase побайтно совпадает со сборками, прошедшими 76 browser tests на этапе 7.
