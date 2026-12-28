<script setup lang="ts">
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import {useGridPagination} from '@/composables/useGridPagination'
import {ref, onScopeDispose} from 'vue'
import {fetchAuthorArticles} from '@/api/articles'
import EditorialList from '@/components/molecules/EditorialList.vue'
import ArticleCard from '@/components/molecules/ArticleCard.vue'
import ContentPagination from '@/components/molecules/ContentPagination.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import {useNumberedContent} from '@/composables/useNumberedContent'

const props = defineProps<{ id: string }>()
let controller: AbortController | undefined
const {items, page, total, pageCount, loading, error, requestedSize, selectPage, selectSize, retry} =
    useNumberedContent((offset, limit) => {
      controller?.abort()
      controller = new AbortController()
      return fetchAuthorArticles(props.id, offset, limit, controller.signal)
    })

const section = ref<HTMLElement>()
useGridPagination(section, selectSize)
onScopeDispose(() => controller?.abort())
</script>

<template>
  <section ref="section" class="editorial-section paged-section tw:grid tw:gap-content tw:min-w-0" aria-labelledby="author-publications-title">
    <AnchorHeading id="author-publications-title" class="editorial-section__heading author-publications__title">Публикации</AnchorHeading>
    <EditorialList id="author-publications" grid-class="editorial-grid--articles" variant="article"
                   :loading="loading" :placeholders="loading && !items.length ? requestedSize : 0"
                   :pagination="{ page, pages: pageCount }" @page-change="selectPage">
      <ArticleCard v-for="item in items" :key="item.id" :item="item"/>
    </EditorialList>
    <ContentStatus :loading="loading" :error="error" :empty="!items.length" list-id="author-publications" @load="retry"/>
    <ContentPagination v-if="total || loading" :pending="!total" :page="page" :pages="pageCount" label="Публикации" list-id="author-publications" @page-change="selectPage"/>
  </section>
</template>

<style scoped>
.author-publications__title { font: var(--type-display); }
</style>
