<script setup lang="ts">
import {nextTick, onMounted, onUnmounted, ref, watch} from 'vue'
import {useRoute} from 'vue-router'
import {fetchArticle, fetchTeam} from '@/api/articles'
import {catalogSource} from '@/api/catalog'
import {useGridColumns} from '@/composables/useGridColumns'
import {emptyFilters, type FilterOption} from '@/utils/catalog'
import type {ArticlePreview} from '@/types/article'
import CatalogFilters from '@/components/molecules/CatalogFilters.vue'
import EditorialSkeleton from '@/components/atoms/EditorialSkeleton.vue'
import ArticleCard from '@/components/molecules/ArticleCard.vue'

const route = useRoute()
const filters = ref(emptyFilters())
watch(() => route.query.q, q => {
  filters.value.query = typeof q === 'string' ? q : ''
}, {immediate: true})
const authors = ref<FilterOption[]>([])
const tags = ref<FilterOption[]>([])
const items = ref<ArticlePreview[]>([])
const root = ref<HTMLElement>()
const sentinel = ref<HTMLElement>()
const size = useGridColumns(root, () => '--catalog-page-size')
const busy = ref(true)
const error = ref(false)
const offset = ref<number | null>(0)
const lifetime = new AbortController()
let request: AbortController
let observer: IntersectionObserver
let source: ReturnType<typeof catalogSource>
let timer: number | undefined
let sampled = false

// Until a tag directory exists, offer tags from a small sample of real articles.
async function sampleTags(cards: ArticlePreview[]) {
  const names = new Set<string>()
  for (const card of cards.slice(0, 3)) {
    if (lifetime.signal.aborted) return
    const article = await fetchArticle(String(card.id), lifetime.signal).catch(() => null)
    for (const tag of article?.tags ?? []) names.add(tag.toLocaleUpperCase('ru'))
    tags.value = [...names].map(name => ({id: name, name}))
  }
}

async function more() {
  if (busy.value || offset.value === null) return
  const {signal} = request
  busy.value = true
  error.value = false
  observer.disconnect()
  try {
    const page = await source(offset.value, size.value)
    if (signal.aborted) return
    const seen = new Set(items.value.map(item => item.id))
    for (const item of page.items) {
      if (!seen.has(item.id)) items.value.push(item)
      seen.add(item.id)
    }
    offset.value = page.nextOffset
    if (!sampled && page.items.length) {
      sampled = true
      void sampleTags(page.items)
    }
  } catch {
    if (!signal.aborted) error.value = true
  } finally {
    if (!signal.aborted) {
      busy.value = false
      await nextTick()
      if (!signal.aborted && sentinel.value && !error.value && offset.value !== null) observer.observe(sentinel.value)
    }
  }
}

function restart(delay = 0) {
  request?.abort()
  observer.disconnect()
  window.clearTimeout(timer)
  request = new AbortController()
  source = catalogSource({...filters.value, query: filters.value.query.trim()}, request.signal)
  items.value = []
  offset.value = 0
  busy.value = true
  error.value = false
  timer = window.setTimeout(() => {
    busy.value = false
    void more()
  }, delay)
}

onMounted(() => {
  observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) void more()
  }, {rootMargin: '240px'})
  restart()
  watch(() => filters.value.query, () => restart(300))
  watch(() => [filters.value.authors, filters.value.day, filters.value.oldest], () => restart())
  fetchTeam(lifetime.signal).then(groups => {
    const people = groups.flatMap(group => group.people)
    authors.value = [...new Map(people.map(person => [person.id, {...person, id: String(person.id)}])).values()]
  }).catch(() => {
    authors.value = []
  })
})
onUnmounted(() => {
  window.clearTimeout(timer)
  observer.disconnect()
  request.abort()
  lifetime.abort()
})
</script>
<template>
  <div ref="root" class="editorial-home editorial-home--front articles">
    <h1 class="editorial-section__heading">Статьи</h1>
    <CatalogFilters v-model="filters" :authors="authors" :tags="tags"/>
    <div class="editorial-grid" :aria-busy="busy">
      <template v-if="busy && !items.length">
        <EditorialSkeleton v-for="n in size" :key="n" variant="article"/>
      </template>
      <ArticleCard v-for="item in items" :key="item.id" :item="item"/>
    </div>
    <div ref="sentinel" role="status">
      <div v-if="error" class="switches">Не удалось загрузить статьи.
        <button type="button" @click="more">Повторить</button>
      </div>
      <p v-else-if="busy">Загружаем статьи…</p>
      <p v-else-if="!items.length">Ничего не найдено</p>
    </div>
  </div>
</template>
<style scoped>
.articles {
  gap: var(--heading-gap)
}

.articles .editorial-grid {
  grid-template-columns:repeat(var(--catalog-columns), minmax(0, 1fr))
}

[role=status] {
  text-align: center;
  font: var(--type-body)
}

[role=status] .switches {
  justify-content: center;
  align-items: center
}

@media (prefers-reduced-motion: no-preference) {
  .articles .editorial-card {
    animation: reveal var(--motion-list) var(--motion-easing)
  }
}

@media (max-width: 767px) {
  .articles {
    padding-top: var(--space-3)
  }

  .catalog-controls {
    grid-row: 1;
    position: sticky;
    top: calc(var(--header-top) + var(--header-height) + var(--space-2));
    z-index: 10;
    transition: top var(--motion-panel) var(--motion-easing)
  }

  :global(.header--scroll-hidden + main .articles .catalog-controls) {
    top: var(--header-top)
  }
}
</style>
