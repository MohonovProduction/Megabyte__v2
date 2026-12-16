<script setup lang="ts">
import { computed } from 'vue'
import type { Contributor } from '@/types/article'
import { formatEditorialDate } from '@/utils/editorialContent'

const props = defineProps<{ authors: Contributor[]; publishedAt?: string }>()
const date = computed(() => formatEditorialDate(props.publishedAt))
</script>

<template>
  <footer v-if="authors.length || date" class="reader-byline">
    <ul v-if="authors.length">
      <li v-for="(person, index) in authors" :key="index">
        <span v-if="person.role" class="editorial-meta">{{ person.role }}</span>
        <RouterLink v-if="Number.isSafeInteger(person.id) && person.id > 0" :to="{ name: 'author', params: { id: person.id } }">{{ person.name }}</RouterLink>
        <span v-else>{{ person.name }}</span>
      </li>
    </ul>
    <time v-if="date" class="editorial-meta" :datetime="publishedAt">{{ date }}</time>
  </footer>
</template>
