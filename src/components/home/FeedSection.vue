<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { usePublicationsStore } from '@/stores/publications'
import type { Topic } from '@/types/content'
import BaseChip from '@/components/atoms/BaseChip.vue'
import ArticleCard from '@/components/molecules/ArticleCard.vue'
import SectionHeading from '@/components/molecules/SectionHeading.vue'

const store = usePublicationsStore()
const { activeTopic, filteredItems } = storeToRefs(store)
const topics: { value: Topic; label: string }[] = [
  { value: 'all', label: 'Всё' }, { value: 'study', label: 'Учёба' },
  { value: 'science', label: 'Наука' }, { value: 'daily', label: 'Будни' },
  { value: 'entertainment', label: 'Досуг' },
]
const topicLabels: Record<Exclude<Topic, 'all'>, string> = {
  study: 'Учёба', science: 'Наука', daily: 'Будни', entertainment: 'Досуг',
}
</script>

<template>
  <section class="feed container">
    <SectionHeading title="Лента" :count="filteredItems.length" />
    <div class="progress"><i></i></div>
    <div class="filters" aria-label="Фильтр по темам">
      <BaseChip v-for="topic in topics" :key="topic.value" :active="activeTopic === topic.value" :label="topic.label" @select="store.setTopic(topic.value)" />
    </div>
    <div class="cards">
      <ArticleCard v-for="item in filteredItems" :key="item.id" :item="item" :topic-label="topicLabels" />
    </div>
  </section>
</template>
