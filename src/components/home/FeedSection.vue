<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { usePublicationsStore } from '@/stores/publications'
import type { Topic } from '@/types/content'

const store = usePublicationsStore()
const { activeTopic, filteredItems } = storeToRefs(store)
const topics: { value: Topic; label: string }[] = [
  { value: 'all', label: 'Всё' }, { value: 'study', label: 'Учёба' },
  { value: 'science', label: 'Наука' }, { value: 'life', label: 'Будни' },
  { value: 'leisure', label: 'Досуг' },
]
</script>

<template>
  <section class="feed container">
    <div class="section-heading">
      <h2>Лента</h2>
      <div class="filters" aria-label="Фильтр по темам">
        <button v-for="topic in topics" :key="topic.value" :class="{ active: activeTopic === topic.value }" @click="store.setTopic(topic.value)">{{ topic.label }}</button>
      </div>
    </div>
    <div class="cards">
      <RouterLink v-for="item in filteredItems" :key="item.id" class="article-card" :to="`/publication/${item.id}`">
        <span class="article-card__topic">{{ item.topic }}</span>
        <h3>{{ item.title }}</h3>
        <p>{{ item.excerpt }}</p>
        <span class="article-card__arrow">↗</span>
      </RouterLink>
    </div>
  </section>
</template>
