<script setup lang="ts">
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import { useGridPagination } from '@/composables/useGridPagination'
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import { topicLabels, usePublicationsStore } from '@/stores/publications'
import type { Topic } from '@/types/content'
import BaseChip from '@/components/atoms/BaseChip.vue'
import ArticleCard from '@/components/molecules/ArticleCard.vue'
import EditorialList from '@/components/molecules/EditorialList.vue'
import ContentPagination from '@/components/molecules/ContentPagination.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'

const store = usePublicationsStore()
const { activeTopic, items, page, size, total, pageCount, loading, error, requestedSize } = storeToRefs(store)
const topics = { all: 'Всё', ...topicLabels }
const section = ref<HTMLElement>()
const { sizes, changeSize } = useGridPagination(section, () => '--article-columns', store.selectSize, storeToRefs(store).rows)
</script>

<template>
  <section ref="section" class="editorial-section" aria-labelledby="feed-title">
    <div class="section-bar">
      <AnchorHeading id="feed-title" class="editorial-section__heading">Статьи</AnchorHeading>
      <div class="editorial-filters" role="group" aria-label="Фильтр по темам">
        <BaseChip v-for="(label, topic) in topics" :key="topic" :label="label" :active="topic === activeTopic" @select="store.setTopic(topic as Topic)" />
      </div>
    </div>
    <EditorialList
      id="feed-list"
      grid-class="editorial-grid--articles"
      variant="article"
      :loading="loading"
      :placeholders="loading && !items.length ? requestedSize : 0"
      :pagination="{ page, pages: pageCount }"
      @page-change="store.selectPage"
    >
      <ArticleCard v-for="item in items" :key="item.id" :item="item" />
    </EditorialList>
    <ContentStatus :loading="loading" :error="error" :empty="!items.length" list-id="feed-list" @load="store.retry" />
    <ContentPagination v-if="total || loading" :pending="!total" :page="page" :pages="pageCount" :size="total ? size : requestedSize" label="Лента" list-id="feed-list" @page-change="store.selectPage" :sizes="sizes" @size-change="changeSize" />
  </section>
</template>
