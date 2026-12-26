<script setup lang="ts">
import {fetchTopicArticles} from '@/api/articles'
import {topicLabels} from '@/stores/publications'
import ArchiveSection from '@/components/home/ArchiveSection.vue'
import ArticleCard from '@/components/molecules/ArticleCard.vue'

const props = defineProps<{ topic: keyof typeof topicLabels }>()
const fetchPage = (offset: number, limit: number, signal?: AbortSignal) =>
    fetchTopicArticles(props.topic, offset, limit, signal)
</script>

<template>
  <div class="editorial-home editorial-home--front tw:grid tw:grid-cols-1 tw:page-container tw:mx-auto tw:pt-8 tw:pb-section tw:gap-section">
    <ArchiveSection id="topic" :title="topicLabels[topic]" :fetch-page="fetchPage" :item-key="item => item.id" page-heading>
      <template #default="{ item }">
        <ArticleCard :item="item"/>
      </template>
    </ArchiveSection>
  </div>
</template>
