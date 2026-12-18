<script setup lang="ts" generic="T">
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import {useGridPagination} from '@/composables/useGridPagination'
import {onScopeDispose, ref} from 'vue'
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
}>()
const section = ref<HTMLElement>()
let controller: AbortController | undefined


const {items, page, size, total, pageCount, loading, error, requestedSize, selectPage, selectSize, retry} =
    useNumberedContent((offset, limit) => {
      controller?.abort()
      controller = new AbortController()
      return props.fetchPage(offset, limit, controller.signal)
    })

const {
  sizes,
  changeSize
} = useGridPagination(section, () => props.catalog ? '--podcast-columns' : props.paper ? '--archive-columns' : '--article-columns', selectSize)
onScopeDispose(() => controller?.abort())
defineExpose({ retry })
</script>

<template>
  <section ref="section" class="editorial-section" :aria-labelledby="`${id}-title`">
    <AnchorHeading :id="`${id}-title`" class="editorial-section__heading">{{ title }}</AnchorHeading>
    <EditorialList
        :id="`${id}-list`"
        :grid-class="catalog ? 'series-grid series-grid--catalog' : paper ? 'editorial-grid--paper' : 'editorial-grid--articles'"
        :variant="catalog ? 'series' : paper ? 'paper' : undefined"
        :loading="loading"
        :placeholders="loading && !items.length ? requestedSize : 0"
        :pagination="{ page, pages: pageCount }" @page-change="selectPage"
    >
      <slot v-for="item in items" :key="itemKey(item)" :item="item"/>
    </EditorialList>
    <ContentStatus :loading="loading" :error="error" :empty="!items.length" :list-id="`${id}-list`" @load="retry"/>
    <ContentPagination v-if="total || loading" :pending="!total" :page="page" :pages="pageCount" :size="total ? size : requestedSize" :sizes="sizes" :label="title" :list-id="`${id}-list`" @page-change="selectPage" @size-change="changeSize"/>
  </section>
</template>
