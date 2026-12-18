<script setup lang="ts">
import { onScopeDispose, ref } from 'vue'
import { formatEditorialDate } from '@/utils/editorialContent'
import { fetchPapers } from '@/api/content'
import { latestPublishedRelease } from '@/utils/latestRelease'
import type { Paper } from '@/types/content'
import ArchiveSection from '@/components/home/ArchiveSection.vue'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'

export type HomePaperSnapshot = { first?: Paper; published?: Paper; loading: boolean; error: boolean }
const props = defineProps<{ id: string; title: string; type: 'newspaper' | 'newton'; observeLatest?: boolean }>()
const emit = defineEmits<{ latest: [snapshot: HomePaperSnapshot] }>()
const archive = ref<{ retry: () => Promise<void> }>()
let hasObservation = false
let scan: AbortController | undefined
onScopeDispose(() => scan?.abort())

async function fetchPage(offset: number, limit: number, signal?: AbortSignal) {
  const type = props.type
  const observe = props.observeLatest && offset === 0 && !hasObservation && !scan
  if (observe) emit('latest', { loading: true, error: false })
  try {
    const page = await fetchPapers(type, offset, limit, signal)
    if (observe && !signal?.aborted) {
      const first = page.items[0]
      const published = latestPublishedRelease(page.items)
      if (published || page.nextOffset === null) {
        hasObservation = true
        emit('latest', { first, published, loading: false, error: false })
      } else {
        // Only scan deeper if the actual first page had no published candidate.
        // Do not block or refetch the normal archive section.
        emit('latest', { first, loading: true, error: false })
        scan = new AbortController()
        void findPublished(first, page.nextOffset, limit, scan.signal).finally(() => { scan = undefined })
      }
    }
    return page
  } catch (error) {
    if (observe && !signal?.aborted) emit('latest', { loading: false, error: true })
    throw error
  }
}

async function findPublished(first: Paper | undefined, cursor: number, limit: number, signal?: AbortSignal) {
  try {
    while (!signal?.aborted && !hasObservation) {
      const page = await fetchPapers(props.type, cursor, limit, signal)
      if (signal?.aborted || hasObservation) return
      const published = latestPublishedRelease(page.items)
      if (published || page.nextOffset === null || page.nextOffset <= cursor) {
        hasObservation = true
        emit('latest', { first, published, loading: false, error: false })
        return
      }
      cursor = page.nextOffset
    }
  } catch {
    if (!signal?.aborted && !hasObservation) emit('latest', { first, loading: false, error: true })
  }
}
function retry() { return archive.value?.retry() }
defineExpose({ retry })
</script>

<template>
  <ArchiveSection ref="archive" :id="id" :title="title" :fetch-page="fetchPage" :item-key="(item) => item.id" paper>
    <template #default="{ item }">
      <ArchiveCard :title="item.title" :meta="formatEditorialDate(item.date)" :cover="item.cover" :to="{ name: 'newspaper', params: { id: item.id } }" paper/>
    </template>
  </ArchiveSection>
</template>
