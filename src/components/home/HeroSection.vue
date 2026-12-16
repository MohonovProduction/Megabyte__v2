<script setup lang="ts">
import { fetchFeatured } from '@/api/content'
import EditorialSkeleton from '@/components/atoms/EditorialSkeleton.vue'
import ArticleCard from '@/components/molecules/ArticleCard.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import { usePagedContent } from '@/composables/usePagedContent'

const { items, loading, error, loadMore } = usePagedContent(fetchFeatured, (item) => item.id)
void loadMore()
</script>

<template>
  <section class="editorial-section" aria-labelledby="featured-title">
<!--    <h1 id="featured-title" class="editorial-section__heading">Главное</h1>-->
    <div v-if="items[0] || loading" class="featured-grid" :aria-busy="loading">
      <ArticleCard v-if="items[0]" :item="items[0]" variant="featured" />
      <EditorialSkeleton v-else variant="featured" />
      <div v-if="items.length > 1 || loading" class="featured-grid__list">
        <ArticleCard v-for="item in items.slice(1)" :key="item.id" :item="item" variant="compact" />
        <EditorialSkeleton v-for="index in loading ? 3 : 0" :key="index" variant="compact" />
      </div>
    </div>
    <ContentStatus :loading="loading" :error="error" :empty="!items.length" @load="loadMore" />
  </section>
</template>
