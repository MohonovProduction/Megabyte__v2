<script setup lang="ts">
import { useGridPagination } from '@/composables/useGridPagination'
import { ref, onScopeDispose } from 'vue'
import { fetchAuthorArticles } from '@/api/articles'
import ArticleCard from '@/components/molecules/ArticleCard.vue'
import ContentPagination from '@/components/molecules/ContentPagination.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import { useNumberedContent } from '@/composables/useNumberedContent'

const props = defineProps<{ id: string }>()
let controller: AbortController | undefined
const { items, page, size, total, pageCount, loading, error, selectPage, selectSize, retry } =
  useNumberedContent((offset, limit) => {
    controller?.abort()
    controller = new AbortController()
    return fetchAuthorArticles(props.id, offset, limit, controller.signal)
  })

const section = ref<HTMLElement>()
const { sizes, changeSize } = useGridPagination(section, () => '--article-columns', selectSize)
onScopeDispose(() => controller?.abort())
</script>

<template>
  <section ref="section" class="editorial-section" aria-labelledby="author-publications-title">
    <h2 id="author-publications-title" class="reader-section-heading">Публикации</h2>
    <div id="author-publications" class="editorial-grid editorial-grid--articles" :aria-busy="loading">
      <ArticleCard v-for="item in items" :key="item.id" :item="item" />
    </div>
    <ContentStatus :loading="loading" :error="error" :empty="!items.length" list-id="author-publications" @load="retry" />
    <ContentPagination v-if="total" :page="page" :pages="pageCount" :size="size" label="Публикации" list-id="author-publications" @page-change="selectPage" :sizes="sizes" @size-change="changeSize" />
  </section>
</template>
