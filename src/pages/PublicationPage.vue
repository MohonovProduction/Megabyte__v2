<script setup lang="ts">
import { bindPrepositions } from '@/utils/editorialContent'
import { ref, toRef, watch } from 'vue'
import { fetchArticle, recordArticleView } from '@/api/articles'
import AppIcon from '@/components/atoms/AppIcon.vue'
import ArticleBody from '@/components/article/ArticleBody.vue'
import ArticleRecommendations from '@/components/article/ArticleRecommendations.vue'
import ArticleByline from '@/components/molecules/ArticleByline.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import { useRouteResource } from '@/composables/useRouteResource'

const props = defineProps<{ id: string }>()
const { data: article, status, load } = useRouteResource(toRef(props, 'id'), fetchArticle)
const coverFailed = ref(false)
const plural = new Intl.PluralRules('ru')
const minuteForms = { one: 'минута', few: 'минуты', many: 'минут', other: 'минут', zero: 'минут', two: 'минуты' }
const countViews = import.meta.env.PROD && import.meta.env.MODE === 'production' && window.location.origin === import.meta.env.VITE_ARTICLE_VIEWS_ORIGIN
let recorded = false

watch(() => props.id, () => { recorded = false }, { flush: 'sync' })
watch(article, () => { coverFailed.value = false })
watch(article, (value) => {
  if (!countViews || recorded || !value || value.blocks === null || String(value.id) !== props.id) return
  recorded = true
  void recordArticleView(props.id).catch(() => undefined)
}, { flush: 'post' })
</script>

<template>
  <div class="reader-page">
    <template v-if="article">
      <article :key="id" class="reader-article">
        <header class="reader-heading">
          <h1>{{ bindPrepositions(article.title) }}</h1>
          <p v-if="article.minutes" class="reader-reading-time editorial-meta">
            <AppIcon name="schedule" />
            Время чтения: {{ article.minutes }} {{ minuteForms[plural.select(article.minutes)] }}
          </p>
        </header>
        <img v-if="article.cover && !coverFailed" class="reader-cover" :src="article.cover" alt="" fetchpriority="high" decoding="async" @error="coverFailed = true" />
        <ArticleBody v-if="article.blocks" :blocks="article.blocks" />
        <div v-if="article.blocks === null || article.hasUnknownBlocks" class="reader-prose">
          <p v-if="article.blocks === null">Этот формат статьи доступен на действующем сайте.</p>
          <a :href="`https://mbradio.ru/publication/${id}`">Читать оригинал статьи</a>
        </div>
        <ArticleByline :authors="article.authors" :published-at="article.publishedAt" />
      </article>
      <ArticleRecommendations :key="id" :id="id" />
    </template>
    <div v-else-if="status === 'missing'" class="reader-heading">
      <h1>Статья не найдена</h1>
      <RouterLink class="reader-link" :to="{ name: 'home' }">На главную</RouterLink>
    </div>
    <ContentStatus v-else :loading="status === 'loading'" :error="status === 'error'" :empty="false" @load="load" />
  </div>
</template>
