<script setup lang="ts" generic="T">
import { computed, onMounted, onScopeDispose, ref } from 'vue'
import type { ContentPage } from '@/api/content'
import ContentPagination from '@/components/molecules/ContentPagination.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import EditorialList from '@/components/molecules/EditorialList.vue'
import { defaultPageSizes, useNumberedContent } from '@/composables/useNumberedContent'

const props = defineProps<{
  id: string
  title: string
  fetchPage: (offset: number, limit: number, signal?: AbortSignal) => Promise<ContentPage<T>>
  itemKey: (item: T) => string | number
  paper?: boolean
  fitRows?: boolean
}>()
const section = ref<HTMLElement>()
const columns = ref(1)
const rows = ref(1)
const sizes = computed(() => props.fitRows ? [columns.value, columns.value * 2, columns.value * 3] : defaultPageSizes)
let controller: AbortController | undefined
let observer: ResizeObserver | undefined

const { items, page, size, total, pageCount, loading, error, requestedSize, selectPage, selectSize, retry } =
  useNumberedContent((offset, limit) => {
    controller?.abort()
    controller = new AbortController()
    return props.fetchPage(offset, limit, controller.signal)
  })

function syncColumns() {
  const element = section.value
  if (!element) return
  const token = props.paper ? '--archive-columns' : '--article-columns'
  const next = Number.parseInt(getComputedStyle(element).getPropertyValue(token), 10)
  if (next > 0) columns.value = next
}

onMounted(() => {
  if (!props.fitRows) {
    void selectPage(1)
    return
  }

  syncColumns()
  void selectSize(columns.value)
  observer = new ResizeObserver(() => {
    const previous = columns.value
    syncColumns()
    if (previous !== columns.value) void selectSize(columns.value * rows.value, true)
  })
  if (section.value) observer.observe(section.value)
})

onScopeDispose(() => {
  observer?.disconnect()
  controller?.abort()
})

function changeSize(value: number) {
  if (props.fitRows) rows.value = value / columns.value
  return selectSize(value)
}
</script>

<template>
  <section ref="section" class="editorial-section" :aria-labelledby="`${id}-title`">
    <h2 :id="`${id}-title`" class="editorial-section__heading">{{ title }}</h2>
    <EditorialList
      :id="`${id}-list`"
      :grid-class="paper ? 'editorial-grid--paper' : 'editorial-grid--articles'"
      :variant="paper ? 'paper' : undefined"
      :loading="loading"
      :placeholders="loading && !items.length ? requestedSize : 0"
    >
      <slot v-for="item in items" :key="itemKey(item)" :item="item" />
    </EditorialList>
    <ContentStatus :loading="loading" :error="error" :empty="!items.length" :list-id="`${id}-list`" @load="retry" />
    <ContentPagination v-if="total || loading" :pending="!total" :page="page" :pages="pageCount" :size="total ? size : requestedSize" :sizes="sizes" :label="title" :list-id="`${id}-list`" @page-change="selectPage" @size-change="changeSize" />
  </section>
</template>
