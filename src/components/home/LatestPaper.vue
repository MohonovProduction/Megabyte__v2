<script setup lang="ts">
import {fetchPapers} from '@/api/content'
import {usePagedContent} from '@/composables/usePagedContent'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'
import EditorialSkeleton from '@/components/atoms/EditorialSkeleton.vue'

const props = defineProps<{ type: 'newspaper' | 'newton' }>()
const {items, loading, error, loadMore} = usePagedContent(() => fetchPapers(props.type, 0, 1), item => item.id)
void loadMore()
</script>
<template>
  <EditorialSkeleton v-if="loading" variant="paper"/>
  <button v-else-if="error" class="editorial-button" @click="loadMore">Повторить загрузку</button>
  <ArchiveCard v-else-if="items[0]" :title="items[0].title" :cover="items[0].cover" paper
               :to="{ name: 'newspaper', params: { id: items[0].id } }"/>
</template>
