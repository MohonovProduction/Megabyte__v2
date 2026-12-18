<script setup lang="ts">
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import { useGridPagination } from '@/composables/useGridPagination'
import { ref, onBeforeUnmount } from 'vue'
import { storeToRefs } from 'pinia'
import { topicLabels, usePublicationsStore } from '@/stores/publications'
import type { Topic } from '@/types/content'
import BaseChip from '@/components/atoms/BaseChip.vue'
import ArticleCard from '@/components/molecules/ArticleCard.vue'
import { useSwipe } from '@/composables/useSwipe'
import EditorialList from '@/components/molecules/EditorialList.vue'
import ContentPagination from '@/components/molecules/ContentPagination.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'

const store = usePublicationsStore()
const { activeTopic, items, page, size, total, pageCount, loading, error, requestedSize } = storeToRefs(store)
const topics = { all: 'Всё', ...topicLabels }
const swipe = useSwipe(
  () => { if (!loading.value && page.value > 1) void store.selectPage(page.value - 1) },
  () => { if (!loading.value && page.value < pageCount.value) void store.selectPage(page.value + 1) },
)

const section = ref<HTMLElement>()
const { sizes, changeSize } = useGridPagination(section, () => '--article-columns', store.selectSize, storeToRefs(store).rows)
onBeforeUnmount(swipe.cancel)
</script>

<template>
  <section ref="section" class="editorial-section" aria-labelledby="feed-title">
    <AnchorHeading id="feed-title" class="editorial-section__heading">Лента</AnchorHeading>
    <div class="editorial-filters" role="group" aria-label="Фильтр по темам">
      <BaseChip v-for="(label, topic) in topics" :key="topic" :label="label" :active="topic === activeTopic" @select="store.setTopic(topic as Topic)" />
    </div>
    <EditorialList
      id="feed-list"
      grid-class="editorial-grid--articles editorial-grid--swipe"
      variant="article"
      :loading="loading"
      :placeholders="loading && !items.length ? requestedSize : 0"
      @pointerdown="swipe.pointerDown"
      @pointermove="swipe.pointerMove"
      @dragstart.prevent
      @click.capture="swipe.suppressClick"
    >
      <ArticleCard v-for="item in items" :key="item.id" :item="item" />
    </EditorialList>
    <ContentStatus :loading="loading" :error="error" :empty="!items.length" list-id="feed-list" @load="store.retry" />
    <ContentPagination v-if="total || loading" :pending="!total" :page="page" :pages="pageCount" :size="total ? size : requestedSize" label="Лента" list-id="feed-list" @page-change="store.selectPage" :sizes="sizes" @size-change="changeSize" />
  </section>
</template>
