<script setup lang="ts">
import {formatEditorialDate} from '@/utils/editorialContent'
import {fetchPapers} from '@/api/content'
import ArchiveSection from '@/components/home/ArchiveSection.vue'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'
import {paperIssuePath} from '@/utils/paperRoutes'

const props = defineProps<{ id: string; title: string; type: 'newspaper' | 'newton'; pageHeading?: boolean }>()

function fetchPage(offset: number, limit: number, signal?: AbortSignal) {
  return fetchPapers(props.type, offset, limit, signal)
}
</script>

<template>
  <ArchiveSection :id="id" :title="title" :fetch-page="fetchPage" :item-key="(item) => item.id" :page-heading="pageHeading" :infinite="pageHeading" paper>
    <template #default="{ item }">
      <ArchiveCard :title="item.title" :meta="formatEditorialDate(item.date)" :cover="item.cover" :to="paperIssuePath(type, item.id)" :align-cover-copy="pageHeading" paper/>
    </template>
  </ArchiveSection>
</template>
