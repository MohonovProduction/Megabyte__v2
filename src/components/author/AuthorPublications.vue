<script setup lang="ts">
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import {useInfiniteContent} from '@/composables/useInfiniteContent'
import {ref} from 'vue'
import {fetchAuthorArticles} from '@/api/articles'
import EditorialList from '@/components/molecules/EditorialList.vue'
import ArticleCard from '@/components/molecules/ArticleCard.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'

const props = defineProps<{ id: string }>()
const section = ref<HTMLElement>()
const tail = ref<HTMLElement>()
const {items, loading, error, empty, more, placeholders, load} = useInfiniteContent(
  section, tail,
  (offset, limit, signal) => fetchAuthorArticles(props.id, offset, limit, signal),
  item => item.id,
)
</script>

<template>
  <section ref="section" class="editorial-section paged-section tw:grid tw:gap-content tw:min-w-0" aria-labelledby="author-publications-title">
    <AnchorHeading id="author-publications-title" class="editorial-section__heading author-publications__title">Публикации</AnchorHeading>
    <EditorialList id="author-publications" grid-class="editorial-grid--articles" variant="article"
                   :loading="loading" :placeholders="placeholders" incremental>
      <ArticleCard v-for="item in items" :key="item.id" :item="item"/>
    </EditorialList>
    <div ref="tail" class="tw:min-h-1" data-feed-tail>
      <ContentStatus :loading="loading" :error="error" :empty="empty" :more="more"
                     align="center" visible-loading more-label="Загрузить ещё" list-id="author-publications" @load="load"/>
    </div>
  </section>
</template>

<style scoped>
.author-publications__title { font: var(--type-display); }
</style>
