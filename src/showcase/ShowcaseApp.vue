<script setup lang="ts">
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import { ref } from 'vue'
import DialogSheet from '@/components/molecules/DialogSheet.vue'
import NotFoundState from '@/components/molecules/NotFoundState.vue'
import PageStatus from '@/components/molecules/PageStatus.vue'
import AvatarImage from '@/components/atoms/AvatarImage.vue'
import ArticleCard from '@/components/molecules/ArticleCard.vue'
import BaseButton from '@/components/atoms/BaseButton.vue'
import SegmentedControl from '@/components/molecules/SegmentedControl.vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import BaseChip from '@/components/atoms/BaseChip.vue'
import EditorialSkeleton from '@/components/atoms/EditorialSkeleton.vue'
import IconButton from '@/components/atoms/IconButton.vue'
import ContentPagination from '@/components/molecules/ContentPagination.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import EditorialList from '@/components/molecules/EditorialList.vue'
import EditorialExamples from './EditorialExamples.vue'
import LatestReleaseHero, { type ReleaseHeroStage } from '@/components/layout/LatestReleaseHero.vue'
import samplePaperCover from './paper-cover.svg'
import { demoEpisodes } from './podcastFixtures'
import CookieBanner from '@/components/layout/CookieBanner.vue'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import MobileMenu from '@/components/layout/MobileMenu.vue'
import StateMatrix from './StateMatrix.vue'
import TokenGallery from './TokenGallery.vue'
import MotionLab from './MotionLab.vue'
import ComponentRegistry from './ComponentRegistry.vue'
import PodcastExamples from './PodcastExamples.vue'
import LoadingExample from './LoadingExample.vue'
import { chipStates, listStates, sections } from './fixtures'

import CatalogFilters from '@/components/molecules/CatalogFilters.vue'
import { emptyFilters } from '@/utils/catalog'
const catalog = ref(emptyFilters())
const sampleCard = { id: 1, title: 'Демонстрационная статья', excerpt: 'Текст редакционной карточки', cover: samplePaperCover, date: '25 декабря', topic: 'science' as const }
const chipSelected = ref(false)
const demoMenuOpen = ref(false)
const cookieDemoVisible = ref(true)
const demoNavLinks = [{ label: 'Статьи', to: '/articles' }, { label: 'Подкасты', to: '/podcasts' }, { label: 'На бумаге', to: '/paper-materials' }, { label: 'Большие истории', to: '/stories' }, { label: 'О нас', to: '/about' }]
function preventExternalNavigation(event: MouseEvent) {
  const link = (event.target as HTMLElement)?.closest<HTMLAnchorElement>('a[href]')
  if (link && /^https?:/.test(link.href) && new URL(link.href).origin !== window.location.origin) event.preventDefault()
}
const demoSegment = ref('first')
const demoIconSegment = ref('single')
const demoDisabledSegment = ref('single')
const demoIconSegments = [
  {value: 'single', label: 'Одна страница', icon: 'article'},
  {value: 'spread', label: 'Две страницы', icon: 'menu_book'},
  {value: 'flip', label: 'Перелистывание', icon: 'auto_stories'},
]
const demoClicks = ref(0)
const demoSheet = ref<InstanceType<typeof DialogSheet>>()
const iconSelected = ref(false)
const page = ref(1)
const retryMessage = ref('')
const releaseState = ref<ReleaseHeroStage>('ready')
const releaseStates = [
  { id: 'ready', label: 'Готов' }, { id: 'loading', label: 'Загрузка' },
  { id: 'error', label: 'Ошибка' }, { id: 'empty', label: 'Пусто' },
] as const
const samplePaper = { title: 'Как студенческая редакция собирает новый номер', date: '2026-11-30', cover: samplePaperCover }
</script>

<template>
  <div class="site-shell--editorial showcase tw:page-container tw:mx-auto" @click.capture="preventExternalNavigation">
    <a class="showcase__skip" href="#showcase-main">К примерам</a>
    <header class="showcase__header">
      <p class="editorial-meta">Мегабайт / дизайн-система</p>
      <h1>Витрина компонентов</h1>
      <p>Служебное превью. Здесь используются компоненты и стили сайта, а данные в примерах демонстрационные.</p>
      <a class="showcase__registry-link" href="#registry">Реестр компонентов и статус примеров</a>
    </header>

    <div class="showcase__content">
      <nav class="showcase__nav" aria-label="Разделы витрины">
        <a v-for="section in sections" :key="section.id" :href="'#' + section.id">{{ section.title }}</a>
      </nav>

      <main id="showcase-main" class="showcase__main" tabindex="-1">
        <section v-for="section in sections" :id="section.id" :key="section.id"
                 class="showcase__section" :aria-labelledby="section.id + '-title'" tabindex="-1">
          <div class="showcase__intro">
            <h2 :id="section.id + '-title'">{{ section.title }}</h2>
            <p class="editorial-meta">{{ section.description }}</p>
          </div>

          <template v-if="section.id === 'atoms'">
            <div id="base-button-demo" class="showcase__sample">
              <h3>BaseButton · состояния</h3>
              <div class="showcase__row">
                <BaseButton variant="primary" @click="demoClicks++">Основная кнопка</BaseButton>
                <BaseButton variant="secondary">Вторичная кнопка</BaseButton>
                <BaseButton variant="ghost">Прозрачная кнопка</BaseButton>
                <BaseButton disabled>Недоступная кнопка</BaseButton>
                <BaseButton busy @click="demoClicks++">Занятая кнопка</BaseButton>
                <BaseButton href="#base-button-demo">Ссылка-кнопка</BaseButton>
              </div>
              <p role="status">Нажатий: {{ demoClicks }}</p>
              <BaseChip removable label="Тема"/>
              <SegmentedControl v-model="demoSegment" label="Пример сегментов" :options="[{value:'first',label:'Первый'},{value:'second',label:'Второй'}]"/>
              <h3>SegmentedControl · иконки</h3>
              <div class="showcase__row">
                <SegmentedControl v-model="demoIconSegment" variant="icons" label="Пример режимов чтения" :options="demoIconSegments"/>
                <SegmentedControl v-model="demoDisabledSegment" variant="icons" label="Пример недоступного режима" :options="demoIconSegments.map(option => ({...option, disabled: option.value === 'spread'}))"/>
              </div>
            </div>
            <StateMatrix id="chip-states" title="BaseChip · фильтр" :states="chipStates">
              <template #sample="{ state }">
                <BaseChip label="Учёба" :active="state.active" :disabled="state.disabled"/>
              </template>
            </StateMatrix>
            <div class="showcase__sample">
              <h3>Интерактивные примеры</h3>
              <div class="showcase__row editorial-filters">
                <BaseChip label="Наука" :active="chipSelected" @select="chipSelected = !chipSelected"/>
                <IconButton
                  :icon="iconSelected ? 'bookmark_added' : 'bookmark'"
                  label="Закладка"
                  :aria-pressed="iconSelected"
                  @click="iconSelected = !iconSelected"
                />
                <AppIcon name="podcasts"/>
              </div>
              <p class="editorial-meta">Перейди клавишей Tab к кнопкам, чтобы проверить реальный фокус.</p>
            </div>
            <div id="avatar-demo" class="showcase__sample">
              <h3>AvatarImage · размеры и резервное изображение</h3>
              <div class="showcase__row"><AvatarImage size="chip"/><AvatarImage size="option"/><AvatarImage size="portrait"/><AvatarImage size="profile"/></div>
              <div class="showcase__row"><AvatarImage :src="samplePaperCover" size="portrait"/><AvatarImage src="/not-an-avatar.png" size="portrait"/></div>
            </div>
            <PodcastExamples level="atoms"/>
          </template>

          <template v-else-if="section.id === 'molecules'">
            <div id="article-card-demo" class="showcase__sample">
              <h3>ArticleCard · варианты</h3>
              <ArticleCard :item="sampleCard" variant="featured" heading-level="h2" :show-topic="false" :show-date="false"/>
              <ArticleCard :item="sampleCard"/>
              <ArticleCard :item="sampleCard" variant="compact"/>
              <ArticleCard :item="sampleCard" variant="text" :show-topic="false"/>
            </div>
            <div id="dialog-sheet-demo" class="showcase__sample">
              <h3>DialogSheet · фокус и закрытие</h3>
              <BaseButton @click="demoSheet?.open($event.currentTarget as HTMLElement)">Открыть пример диалога</BaseButton>
              <PageStatus embedded title="Материал не найден" description="Пример пустой страницы"/>
            </div>
            <div id="catalog-filters" class="showcase__sample">
              <h3>Фильтры каталога статей</h3>
              <CatalogFilters v-model="catalog" :authors="[{id:'1',name:'Анна Иванова'},{id:'2',name:'Иван Петров'}]"
                :tags="['Наука','История','Кино'].map(name => ({id:name,name}))"/>
            </div>
            <StateMatrix id="list-states" title="ContentStatus · состояния выдачи" :states="listStates">
              <template #sample="{ state }">
                <ContentStatus
                  :loading="state.loading"
                  :error="state.error"
                  :empty="state.empty"
                  @load="retryMessage = 'Кнопка нажата. Витрина не отправляет запрос.'"
                />
              </template>
            </StateMatrix>
            <p v-if="retryMessage" role="status" class="editorial-meta">{{ retryMessage }}</p>
            <div class="showcase__sample">
              <h3>ContentPagination · страницы и объём</h3>
              <p id="showcase-page-info" aria-live="polite">Страница {{ page }} из 7.</p>
              <ContentPagination :page="page" :pages="7"
                                 list-id="showcase-page-info" label="Демонстрационная выдача"
                                 @page-change="page = $event"/>
            </div>
            <PodcastExamples level="molecules"/>
            <div class="showcase__sample">
              <AnchorHeading as="h3" id="anchor-heading-demo">Заголовок со ссылкой на раздел</AnchorHeading>
              <p class="editorial-meta">Наведи указатель или перейди к значку клавишей Tab. Нажми на заголовок или значок, чтобы скопировать ссылку.</p>
            </div>
            <LoadingExample />
          </template>

          <template v-else-if="section.id === 'organisms'">
            <EditorialExamples/>
            <div class="showcase__sample">
              <h3>Редакционная выдача · каркас загрузки</h3>
              <EditorialList id="showcase-editorial-list" grid-class="editorial-grid--articles"
                             :loading="true" :placeholders="3" variant="article"/>
            </div>
            <PodcastExamples level="organisms"/>
          </template>

          <template v-else-if="section.id === 'layout'">
            <div id="grid-contract-demo" class="showcase__sample">
              <h3>Grid System · 4 / 8 / 12</h3>
              <p class="editorial-meta">Общий внешний контейнер до 1280 px; поля 16 / 24 / 48, зазоры 16 / 20 / 24 px. Количество колонок зависит от ширины окна.</p>
              <div class="grid-example tw:grid tw:grid-cols-page tw:gap-x-column tw:overflow-hidden" aria-hidden="true">
                <span v-for="column in 12" :key="column" class="tw:bg-control tw:rounded-small tw:overflow-hidden tw:grid tw:place-items-center tw:type-meta">{{ column }}</span>
              </div>
              <div class="grid-example__reader tw:w-full tw:max-w-reader tw:mx-auto tw:bg-control tw:p-3 tw:rounded-small tw:type-body">Вложенная мера статьи · до 65ch</div>
              <div class="grid-example__pdf tw:w-full tw:mx-auto tw:bg-control tw:p-3 tw:rounded-small tw:type-body">Вложенная ширина PDF · до 960px</div>
            </div>
            <div class="showcase__sample">
              <h3>«Главное» · редакционная сетка</h3>
              <p class="editorial-meta">Сетка страницы на собственных скелетонах: широкий блок и колонка компактных материалов.</p>
              <div class="featured-grid">
                <EditorialSkeleton variant="featured"/>
                <div class="featured-grid__list">
                  <EditorialSkeleton v-for="index in 2" :key="index" variant="compact"/>
                </div>
              </div>
            </div>
            <div id="section-intro-demo" class="showcase__sample">
              <h3>LatestReleaseHero · последний выпуск</h3>
              <p class="editorial-meta">Стопка печатного выпуска и квадратная обложка подкаста. Данные демонстрационные.</p>
              <div class="editorial-filters" role="group" aria-label="Состояния последнего выпуска">
                <BaseChip v-for="entry in releaseStates" :key="entry.id" :label="entry.label"
                          :active="releaseState === entry.id" @select="releaseState = entry.id"/>
              </div>
              <LatestReleaseHero id="release-paper-demo" format="newspaper" label="Газета «Мегабайт»"
                                 :release="releaseState === 'ready' ? samplePaper : undefined" :status="releaseState"
                                 catalog-label="К выпускам газеты" :catalog-to="'/paper-materials/newspaper'">
                <template #action><BaseButton type="button" variant="primary">Читать выпуск</BaseButton></template>
              </LatestReleaseHero>
              <LatestReleaseHero id="release-podcast-demo" format="podcast" label="Подкасты"
                                 :releases="releaseState === 'ready' ? demoEpisodes : []" :status="releaseState"
                                 catalog-label="К подкастам" :catalog-to="{ name: 'podcasts' }">
                <template #action><BaseButton type="button" variant="primary">Слушать</BaseButton></template>
              </LatestReleaseHero>
            </div>
            <div id="site-header-demo" class="showcase__sample showcase__header-demo">
              <h3>SiteHeader · шапка</h3>
              <p class="editorial-meta">Шапка и живой поиск. Внутренние ссылки используют память маршрутизатора; внешние переходы отключены.</p>
              <SiteHeader/>
            </div>
            <div id="mobile-menu-demo" class="showcase__sample showcase__menu-demo">
              <h3>MobileMenu · захлёст карточки, отложенное появление пунктов, Escape и возврат фокуса</h3>
              <MobileMenu :open="demoMenuOpen" :links="demoNavLinks" @toggle="demoMenuOpen = !demoMenuOpen" @close="demoMenuOpen = false"/>
            </div>
            <div class="showcase__sample">
              <h3>SiteFooter · тёмный подвал</h3>
              <p class="editorial-meta">Предпросмотр каркаса. Ссылки внутри примера неактивны.</p>
              <SiteFooter inert/>
            </div>
            <div id="cookie-notice-demo" class="showcase__sample">
              <h3>CookieBanner · уведомление</h3>
              <CookieBanner inline :visible="cookieDemoVisible" @dismiss="cookieDemoVisible = false"/>
              <BaseButton v-if="!cookieDemoVisible" @click="cookieDemoVisible = true">Показать уведомление</BaseButton>
            </div>
            <div id="not-found-demo" class="showcase__sample">
              <h3>NotFoundState · единая страница ошибки</h3>
              <NotFoundState inline/>
            </div>
            <PodcastExamples level="layout"/>
          </template>

          <MotionLab v-else-if="section.id === 'motion'"/>
          <TokenGallery v-else/>
        </section>
        <ComponentRegistry/>
      </main>
    </div>
    <DialogSheet ref="demoSheet" label="Пример панели"><p>Демонстрационная панель</p></DialogSheet>
  </div>
</template>

<style scoped>
.showcase {
  padding-block: var(--space-8) var(--section-gap);
}
.showcase__skip {
  position: absolute;
  inset-block-start: var(--space-2);
  inset-inline-start: var(--page-gutter);
  padding: var(--space-2) var(--space-3);
  background: var(--color-surface);
  color: var(--color-ink);
  z-index: 1;
  clip-path: inset(50%);
}
.showcase__skip:focus { clip-path: none; }
.showcase :focus-visible { outline: var(--focus-width) solid var(--color-accent); outline-offset: var(--space-1); }
.showcase__header { display: grid; gap: var(--space-3); padding-block-end: var(--section-content-gap); }
.showcase__header h1 { font: var(--type-display); }
.showcase__header > p { max-inline-size: var(--reader-measure); }
.showcase__registry-link { justify-self: start; color: var(--color-accent); text-decoration: underline; }
.showcase__header :is(h1,p), .showcase__intro :is(h2,p), .showcase__sample > :is(h3,p) { margin: 0; }
.showcase__content {
  display: grid;
  gap: var(--space-8) var(--column-gap);
  align-items: start;
}
.showcase__nav {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  padding-block: var(--space-3);
  border-block: var(--border-width) solid var(--border-subtle);
}
.showcase__nav a {
  display: flex;
  align-items: center;
  min-block-size: var(--size-tap);
  padding-inline: var(--space-3);
  background: var(--color-surface);
  border-radius: var(--radius-pill);
  font: var(--type-compact);
}
.showcase__nav a:hover { color: var(--color-accent); }
.showcase__main { display: grid; gap: var(--section-gap); min-inline-size: 0; }
.showcase__section {
  min-inline-size: 0;
  display: grid;
  gap: var(--section-content-gap);
  scroll-margin-block-start: var(--space-6);
}
.showcase__intro { display: grid; gap: var(--space-2); }
.showcase__intro h2 { font: var(--type-reader-heading); }
.showcase__sample {
  min-inline-size: 0;
  display: grid;
  gap: var(--space-3);
  padding: var(--section-content-gap);
  border-radius: var(--radius-card);
  background: var(--color-surface);
}
.showcase__header-demo :deep(.header) { position: relative; top: auto; width: 100%; }
.showcase__header-demo :deep(.mobile-menu-button) { display: none; }
.showcase__menu-demo :deep(.mobile-menu-button) {
  display: grid; place-items: center; position: static; inline-size: var(--size-tap); block-size: var(--size-tap);
  padding: 0; border: 0; border-radius: var(--radius-pill); color: var(--text-on-selected); background: var(--surface-selected);
}
.showcase__menu-demo :deep(.mobile-menu) {
  display: grid; position: static; inline-size: min(100%, 16rem); gap: var(--space-1); padding: var(--space-2);
  background: var(--surface-control); border-radius: var(--radius-card); box-shadow: none;
}
.showcase__menu-demo :deep(.mobile-menu a) { display: flex; align-items: center; min-block-size: var(--size-tap); padding-inline: var(--space-2); }
.showcase__sample :deep(.footer) { padding: 0; }
.showcase__sample :deep(.footer__inner) { width: 100%; }
.grid-example { grid-template-rows: var(--space-10); grid-auto-rows: 0; }
.grid-example__pdf { max-inline-size: var(--reader-cover-width); }
.showcase__row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); }
@media (min-width: 1200px) {
  .showcase__content { grid-template-columns: minmax(0, 12rem) minmax(0, 1fr); }
  .showcase__nav {
    display: grid;
    position: sticky;
    inset-block-start: var(--space-4);
  }
}
</style>
