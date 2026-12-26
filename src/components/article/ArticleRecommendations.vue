<script setup lang="ts">
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import { toRef } from 'vue'
import { fetchRecommendations } from '@/api/articles'
import ArticleCard from '@/components/molecules/ArticleCard.vue'
import EditorialList from '@/components/molecules/EditorialList.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import { useRouteResource } from '@/composables/useRouteResource'

const props = defineProps<{ id: string }>()
const { data, status, load } = useRouteResource(toRef(props, 'id'), fetchRecommendations)
</script>

<template>
  <section v-if="status !== 'missing' && (status !== 'ready' || data?.length)" class="editorial-section tw:grid tw:gap-content tw:min-w-0" aria-labelledby="related-title">
    <AnchorHeading id="related-title" class="reader-section-heading">Ещё почитать по теме</AnchorHeading>
    <EditorialList id="related-list" grid-class="editorial-grid--articles" variant="article"
      :loading="status === 'loading'" :placeholders="status === 'loading' ? 3 : 0">
      <ArticleCard v-for="item in data" :key="item.id" :item="item" />
    </EditorialList>
    <ContentStatus :loading="status === 'loading'" :error="status === 'error'" :empty="false" list-id="related-list" @load="load" />
  </section>
</template>
