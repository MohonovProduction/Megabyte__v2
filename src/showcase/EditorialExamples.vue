<script setup lang="ts">
import { computed, defineAsyncComponent, onScopeDispose, ref } from 'vue'
import ArticleByline from '@/components/molecules/ArticleByline.vue'
import ArticleBody from '@/components/article/ArticleBody.vue'
import ArticleRecommendations from '@/components/article/ArticleRecommendations.vue'
import AuthorProfile from '@/components/author/AuthorProfile.vue'
import AuthorPublications from '@/components/author/AuthorPublications.vue'
import FeedSection from '@/components/home/FeedSection.vue'
import PaperSection from '@/components/home/PaperSection.vue'
import LatestPaper from '@/components/home/LatestPaper.vue'
import HeroSectionTabs from '@/components/home/HeroSectionTabs.vue'
import ArchiveSection from '@/components/home/ArchiveSection.vue'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'
import PodcastRail from '@/components/home/PodcastRail.vue'
import PdfDownloadButton from '@/components/molecules/PdfDownloadButton.vue'
import BrandLogo from '@/components/atoms/BrandLogo.vue'
import BaseButton from '@/components/atoms/BaseButton.vue'
import sampleCover from './paper-cover.svg'
import { demoPapers, demoStories } from './apiDemo'
import { sampleArticle } from './fixtures'
import { makeDemoPdf } from './pdfFixture'
import type { ArticleBlock } from '@/types/article'

const PdfReader = defineAsyncComponent(() => import('@/components/molecules/PdfReader.vue'))
const image = { url: sampleCover, alt: 'Демонстрационная обложка', caption: 'Обложка редакционного выпуска' }
const blocks: ArticleBlock[] = [...sampleArticle, { kind: 'image', image }, { kind: 'gallery', images: [image, { ...image, caption: 'Второй кадр' }] }]
const pdfUrl = makeDemoPdf()
const bookPdfUrl = makeDemoPdf(6)
const invalidPdfUrl = URL.createObjectURL(new Blob(['Not a PDF'], { type: 'application/pdf' }))
onScopeDispose(() => { URL.revokeObjectURL(pdfUrl); URL.revokeObjectURL(bookPdfUrl); URL.revokeObjectURL(invalidPdfUrl) })
const pdfMode = ref<'ready' | 'book' | 'error'>('ready')
const samplePdfUrl = computed(() => pdfMode.value === 'ready' ? pdfUrl : pdfMode.value === 'book' ? bookPdfUrl : invalidPdfUrl)
const showPdf = ref(false)
const latestError = ref(true)
function fetchArchive(offset: number, limit: number) {
  return Promise.resolve({ items: demoStories.slice(offset, offset + limit), total: demoStories.length, nextOffset: null })
}
</script>

<template>
  <div id="brand-logo-demo" class="editorial-example">
    <h3>BrandLogo · знак издательства</h3>
    <BrandLogo alt="Мегабайт Медиа"/>
    <div class="brand-dark-example">
      <BrandLogo tone="light" alt="Мегабайт Медиа (для тёмной поверхности)"/>
    </div>
  </div>
  <div id="article-body-demo" class="editorial-example">
    <h3>ArticleBody · текст, цитата, изображение, галерея</h3>
    <ArticleByline :authors="[{id:1,name:'Анна Редактор',role:'Автор'},{id:0,name:'Михаил Автор',role:'Фотограф'}]" published-at="2026-12-01"/>
    <ArticleBody :blocks="blocks"/>
    <ArticleRecommendations id="1"/>
  </div>
  <div id="hero-tabs-demo" class="editorial-example">
    <h3>HeroSectionTabs · три типа материалов</h3>
    <HeroSectionTabs :story-items="demoStories"/>
  </div>
  <div id="archive-section-demo" class="editorial-example">
    <h3>ArchiveSection · общий механизм выдачи</h3>
    <ArchiveSection id="demo-archive" title="Истории" :fetch-page="fetchArchive" :item-key="item => item.title">
      <template #default="{ item }"><ArchiveCard :title="item.title" :cover="item.image" :href="item.href"/></template>
    </ArchiveSection>
  </div>
  <div id="feed-demo" class="editorial-example"><h3>FeedSection · фильтр и пагинация</h3><FeedSection/></div>
  <div id="author-profile-demo" class="editorial-example">
    <h3>AuthorProfile · профиль и загрузка</h3>
    <AuthorProfile as="h3" :author="{id:1,name:'Анна Редактор',role:'Редактор',avatar:sampleCover,socials:[]}"/>
    <AuthorProfile/>
  </div>
  <div id="author-publications-demo" class="editorial-example"><h3>AuthorPublications</h3><AuthorPublications id="1"/></div>
  <div id="paper-section-demo" class="editorial-example">
    <h3>PaperSection · печатные выпуски</h3>
    <div class="editorial-grid editorial-grid--paper tw:grid tw:grid-cols-archive tw:gap-y-8 tw:gap-x-column tw:items-start">
      <LatestPaper :issue="demoPapers[0]" :loading="false" :error="false"/>
      <LatestPaper loading :error="false"/>
      <LatestPaper :issue="latestError ? undefined : demoPapers[1]" :loading="false" :error="latestError" @retry="latestError = false"/>
    </div>
    <PaperSection id="demo-papers" title="Архив выпусков" type="newspaper"/>
  </div>
  <div id="podcast-rail-demo" class="editorial-example"><h3>PodcastRail · выпуски и серии</h3><PodcastRail/></div>
  <div id="pdf-reader-demo" class="editorial-example">
    <h3>PdfReader · локальный выпуск</h3>
    <p class="editorial-meta">Нажмите, чтобы открыть пример. Можно проверить одну страницу, развороты, перелистывание, загрузку, ошибку и скачивание.</p>
    <div class="editorial-filters">
      <BaseButton @click="showPdf = true; pdfMode = 'ready'">Открыть PDF</BaseButton>
      <BaseButton @click="showPdf = true; pdfMode = 'book'">Открыть выпуск (6 страниц)</BaseButton>
      <BaseButton @click="showPdf = true; pdfMode = 'error'">Ошибка чтения PDF</BaseButton>
    </div>
    <PdfDownloadButton :url="samplePdfUrl" issue-id="showcase"/>
    <div v-if="showPdf" class="pdf-example" :class="{ 'pdf-example--book': pdfMode === 'book' }">
      <PdfReader :key="pdfMode" :url="samplePdfUrl"/>
    </div>
  </div>
</template>
<style scoped>
.editorial-example { display: grid; min-inline-size: 0; gap: var(--section-content-gap); padding: var(--section-content-gap); border-radius: var(--radius-card); background: var(--color-surface); }
.editorial-example h3 { margin: 0; }
.editorial-example > img { max-inline-size: min(100%, 20rem); }
.brand-dark-example {
  inline-size: fit-content;
  max-inline-size: 100%;
  padding: var(--space-4);
  border-radius: var(--radius-small);
  background: var(--color-footer-surface);
}
.pdf-example { inline-size: min(100%, 32rem); margin-inline: auto; }
.pdf-example--book { inline-size: min(100%, var(--reader-cover-width)); }
</style>
