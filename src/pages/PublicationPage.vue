<script setup lang="ts">
import {updateMetadata} from '@/utils/pageMetadata'
import {computed, ref, toRef, watch} from 'vue'
import {topicLabels} from '@/stores/publications'
import {coverTokens} from '@/utils/articleAccent'
import {articleReaderCover, deferReaderCoverOptimization, shouldTryReaderCoverOptimization} from '@/utils/responsiveImage'
import {useRoute} from 'vue-router'
import {fetchArticle, recordArticleView} from '@/api/articles'
import AppIcon from '@/components/atoms/AppIcon.vue'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import ArticleContents from '@/components/article/ArticleContents.vue'
import ArticleBody from '@/components/article/ArticleBody.vue'
import LegacyArticleBody from '@/components/article/LegacyArticleBody.vue'
import ArticleRecommendations from '@/components/article/ArticleRecommendations.vue'
import ArticleByline from '@/components/molecules/ArticleByline.vue'
import NotFoundState from '@/components/molecules/NotFoundState.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import {useRouteResource} from '@/composables/useRouteResource'

const props = defineProps<{ id: string }>()
const {data: article, status, load} = useRouteResource(toRef(props, 'id'), fetchArticle)
const route = useRoute()
const pagePath = route.path
watch(article, value => {
  if (value && route.path === pagePath) updateMetadata(pagePath, value)
}, {immediate: true})
const editorialLayout = computed(() => route.query.layout === 'editorial')
const badges = computed(() => article.value?.tags.map(label => {
  const normalized = label.trim().toLowerCase().replaceAll('ё', 'е')
  const topic = Object.entries(topicLabels).find(([, title]) =>
      title.toLowerCase().replaceAll('ё', 'е') === normalized)?.[0]
  return {label, topic}
}))
const coverFailed = ref(false)
const coverAttempt = ref<'preferred' | 'original-cors' | 'original'>('preferred')
const coverPreview = computed(() => article.value?.cover && coverAttempt.value === 'preferred' && shouldTryReaderCoverOptimization()
  ? articleReaderCover(article.value.cover, editorialLayout.value ? 'editorial' : 'default') : undefined)
const accent = ref<ReturnType<typeof coverTokens>>()

function onCoverLoad(event: Event) {
  const image = event.target as HTMLImageElement
  if (coverAttempt.value !== 'original' && image.isConnected) accent.value = coverTokens(image)
}

function onCoverError() {
  // Canvas access is necessary for the article's existing color accent.
  // TODO(API #46): permit canvas access to optimized covers across origins.
  // If the optimizer denies CORS, the original public cover can still provide
  // that accent. Retry without CORS only if both canvas-readable sources fail.
  if (coverPreview.value) {
    if (new URL(coverPreview.value.src).origin !== window.location.origin) deferReaderCoverOptimization()
    coverAttempt.value = 'original-cors'
  }
  else if (coverAttempt.value !== 'original') coverAttempt.value = 'original'
  else coverFailed.value = true
}

const plural = new Intl.PluralRules('ru')
const minuteForms = {one: 'минута', few: 'минуты', many: 'минут', other: 'минут', zero: 'минут', two: 'минуты'}
const countViews = import.meta.env.PROD && import.meta.env.MODE === 'production' && window.location.origin === import.meta.env.VITE_ARTICLE_VIEWS_ORIGIN
let recorded = false

watch(() => props.id, () => {
  recorded = false
}, {flush: 'sync'})
watch(article, () => {
  accent.value = undefined
  coverAttempt.value = 'preferred'
  coverFailed.value = false
})
watch(article, (value) => {
  if (!countViews || recorded || !value || value.body.kind === 'unavailable' || String(value.id) !== props.id) return
  recorded = true
  void recordArticleView(props.id).catch(() => undefined)
}, {flush: 'post'})
</script>

<template>
  <NotFoundState v-if="status === 'missing'"/>
  <div v-else class="reader-page tw:grid tw:content-start tw:gap-section tw:page-container tw:min-h-reader-min-height tw:mx-auto tw:pt-12 tw:pb-section" :style="accent" :aria-busy="status === 'loading'">
    <template v-if="article">
      <article :key="id" class="reader-article tw:grid tw:min-w-0 tw:gap-8">
        <template v-if="editorialLayout">
          <header class="reader-heading reader-editorial-heading">
            <h1>{{ article.title }}</h1>
            <p v-if="article.description" class="reader-deck">{{ article.description }}</p>
            <p v-if="article.minutes" class="reader-reading-time editorial-meta">
              Время чтения: {{ article.minutes }} {{ minuteForms[plural.select(article.minutes)] }}
            </p>
          </header>
          <figure v-if="article.cover && !coverFailed" class="reader-editorial-cover">
            <div class="reader-editorial-cover__surface">
              <DecodedImage :key="coverAttempt" :crossorigin="coverAttempt === 'original' ? undefined : 'anonymous'"
                            :src="coverPreview?.src ?? article.cover" :srcset="coverPreview?.srcset" :sizes="coverPreview?.sizes" alt="" fetchpriority="high" @load="onCoverLoad" @error="onCoverError"/>
            </div>
          </figure>
        </template>
        <header v-else class="reader-hero" :class="{ 'reader-hero--covered': article.cover && !coverFailed }">
          <div v-if="article.cover && !coverFailed" class="reader-hero__surface">
            <DecodedImage class="reader-cover" :key="coverAttempt" :crossorigin="coverAttempt === 'original' ? undefined : 'anonymous'"
                          :src="coverPreview?.src ?? article.cover" :srcset="coverPreview?.srcset" :sizes="coverPreview?.sizes" alt="" fetchpriority="high" @load="onCoverLoad" @error="onCoverError"/>
          </div>
          <div class="reader-heading">
            <h1>{{ article.title }}</h1>
            <p v-if="article.minutes" class="reader-reading-time editorial-meta">
              <AppIcon name="schedule"/>
              Время чтения: {{ article.minutes }} {{ minuteForms[plural.select(article.minutes)] }}
            </p>
          </div>
        </header>
        <div v-if="article.tags.length" class="tag-row reader-tags" aria-label="Теги">
          <template v-for="{ label, topic } in badges" :key="label">
            <RouterLink v-if="topic" :to="{ name: 'topic', params: { topic } }">{{ label }}</RouterLink>
            <span v-else>{{ label }}</span>
          </template>
        </div>
        <ArticleByline :authors="article.authors" :published-at="article.publishedAt"/>
        <ArticleContents v-if="article.body.kind !== 'unavailable'"/>
        <ArticleBody v-if="article.body.kind === 'blocks'" :blocks="article.body.blocks"/>
        <LegacyArticleBody v-else-if="article.body.kind === 'legacy'" :nodes="article.body.nodes"/>
        <div v-if="article.body.kind === 'unavailable' || article.body.hasOmittedContent" class="reader-prose">
          <p v-if="article.body.kind === 'unavailable'">Этот формат статьи доступен на действующем сайте.</p>
          <a :href="`https://mbradio.ru/publication/${id}`">Читать оригинал статьи</a>
        </div>
      </article>
      <ArticleRecommendations :key="id" :id="id"/>
    </template>
    <div v-else-if="status === 'loading'" class="reader-article tw:grid tw:min-w-0 tw:gap-8" aria-hidden="true">
      <template v-if="editorialLayout">
        <div class="reader-heading reader-editorial-heading">
          <span class="editorial-skeleton__line editorial-shimmer"/>
          <span class="editorial-skeleton__line editorial-skeleton__line--short editorial-shimmer"/>
        </div>
        <figure class="reader-editorial-cover editorial-shimmer"/>
      </template>
      <div v-else class="reader-hero reader-hero--covered reader-hero--skeleton editorial-shimmer">
        <div class="reader-heading">
          <span class="editorial-skeleton__line"/>
          <span class="editorial-skeleton__line editorial-skeleton__line--short"/>
        </div>
      </div>
      <div class="reader-prose">
        <span v-for="line in 4" :key="line" class="editorial-skeleton__line editorial-shimmer"
              :class="{ 'editorial-skeleton__line--short': line === 4 }"/>
      </div>
    </div>

    <ContentStatus v-else :loading="false" :error="status === 'error'" :empty="false" @load="load"/>
  </div>
</template>
