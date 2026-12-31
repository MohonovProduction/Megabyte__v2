<script setup lang="ts" generic="T">
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import {useGridPagination} from '@/composables/useGridPagination'
import {useInfiniteContent} from '@/composables/useInfiniteContent'
import {computed, onScopeDispose, ref} from 'vue'
import type {ContentPage} from '@/api/content'
import ContentPagination from '@/components/molecules/ContentPagination.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import EditorialList from '@/components/molecules/EditorialList.vue'
import {useNumberedContent} from '@/composables/useNumberedContent'

const props = defineProps<{
  id: string
  title: string
  fetchPage: (offset: number, limit: number, signal?: AbortSignal) => Promise<ContentPage<T>>
  itemKey: (item: T) => string | number
  paper?: boolean
  catalog?: boolean
  pageHeading?: boolean
  infinite?: boolean
  visuallyHiddenHeading?: boolean
}>()
const section = ref<HTMLElement>()
const tail = ref<HTMLElement>()
let controller: AbortController | undefined

// A section's presentation mode is fixed for its route instance. Only the
// dedicated paper archives opt in; home and topic sections remain numbered.
const incremental = props.infinite ? useInfiniteContent(section, tail, props.fetchPage, props.itemKey) : undefined
const numbered = props.infinite ? undefined : useNumberedContent((offset, limit) => {
  controller?.abort()
  controller = new AbortController()
  return props.fetchPage(offset, limit, controller.signal)
})
if (numbered) useGridPagination(section, numbered.selectSize)
onScopeDispose(() => controller?.abort())

const items = computed(() => incremental?.items.value ?? numbered?.items.value ?? [])
const loading = computed(() => incremental?.loading.value ?? numbered?.loading.value ?? false)
const error = computed(() => incremental?.error.value ?? numbered?.error.value ?? false)
const empty = computed(() => incremental?.empty.value ?? !items.value.length)
const more = computed(() => incremental?.more.value ?? false)
const placeholders = computed(() => incremental?.placeholders.value ?? (loading.value && !items.value.length ? numbered?.requestedSize.value ?? 0 : 0))
const pagination = computed(() => numbered ? {page:numbered.page.value, pages:numbered.pageCount.value} : undefined)
const pending = computed(() => !numbered?.total.value)
const showPagination = computed(() => !!numbered && (numbered.total.value || loading.value))
const selectPage = (page: number) => numbered?.selectPage(page)
const retry = () => incremental ? incremental.load() : numbered?.retry()
defineExpose({retry})
</script>

<template>
  <section ref="section" class="editorial-section paged-section tw:grid tw:gap-content tw:min-w-0" :aria-labelledby="`${id}-title`">
    <h1 v-if="pageHeading" :id="`${id}-title`" class="editorial-section__heading">{{ title }}</h1>
    <h2 v-else-if="visuallyHiddenHeading" :id="`${id}-title`" class="sr-only">{{ title }}</h2>
    <AnchorHeading v-else :id="`${id}-title`" class="editorial-section__heading">{{ title }}</AnchorHeading>
    <EditorialList
        :id="`${id}-list`"
        :grid-class="catalog ? 'series-grid series-grid--catalog' : paper ? 'editorial-grid--paper' : 'editorial-grid--articles'"
        :variant="catalog ? 'series' : paper ? 'paper' : undefined"
        :loading="loading"
        :placeholders="placeholders"
        :pagination="pagination" :incremental="infinite" @page-change="selectPage"
    >
      <slot v-for="item in items" :key="itemKey(item)" :item="item"/>
    </EditorialList>
    <div v-if="infinite" ref="tail" class="tw:min-h-1" data-feed-tail>
      <ContentStatus :loading="loading" :error="error" :empty="empty" :more="more" :list-id="`${id}-list`"
                     align="center" visible-loading more-label="Загрузить ещё" @load="retry"/>
    </div>
    <template v-else>
      <ContentStatus :loading="loading" :error="error" :empty="empty" :list-id="`${id}-list`" @load="retry"/>
      <ContentPagination v-if="pagination && showPagination" :pending="pending" :page="pagination.page" :pages="pagination.pages" :label="title" :list-id="`${id}-list`" @page-change="selectPage"/>
    </template>
  </section>
</template>
