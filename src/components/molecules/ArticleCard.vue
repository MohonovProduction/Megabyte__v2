<script setup lang="ts">
import type { Publication, Topic } from '@/types/content'

defineProps<{ item: Publication; topicLabel: Record<Exclude<Topic, 'all'>, string> }>()
</script>

<template>
  <RouterLink class="article-card" :to="`/publication/${item.id}`">
    <div class="article-card__image"><img v-if="item.image" :src="item.image" :alt="item.title" loading="lazy" /><span class="article-card__badge">{{ topicLabel[item.topic] }}</span></div>
    <div class="article-card__copy"><time>{{ item.date }}</time><h3>{{ item.title }}</h3><p>{{ item.excerpt }}</p></div>
  </RouterLink>
</template>
