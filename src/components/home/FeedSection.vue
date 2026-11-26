<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { usePublicationsStore } from '@/stores/publications'
import type { Topic } from '@/types/content'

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
    <div class="section-heading"><h2>Лента</h2><span>{{ filteredItems.length }}</span></div>
    <div class="progress"><i></i></div>
    <div class="filters" aria-label="Фильтр по темам">
        <button v-for="topic in topics" :key="topic.value" :class="{ active: activeTopic === topic.value }" @click="store.setTopic(topic.value)">{{ topic.label }}</button>
    </div>
    <div class="cards">
      <RouterLink v-for="item in filteredItems" :key="item.id" class="article-card" :to="`/publication/${item.id}`">
        <div class="article-card__image"><img v-if="item.image" :src="item.image" :alt="item.title" loading="lazy" /><span class="article-card__badge">{{ topicLabels[item.topic] }}</span></div>
        <div class="article-card__copy"><time>{{ item.date }}</time><h3>{{ item.title }}</h3><p>{{ item.excerpt }}</p></div>
      </RouterLink>
    </div>
  </section>
</template>
