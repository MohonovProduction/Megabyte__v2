<script setup lang="ts">
import AvatarImage from '@/components/atoms/AvatarImage.vue'
import { fetchAuthor } from '@/api/articles'
import type { Author } from '@/types/article'
import { computed, onScopeDispose, reactive } from 'vue'
import type { Contributor } from '@/types/article'
import { formatEditorialDate } from '@/utils/editorialContent'

const props = defineProps<{ authors: Contributor[]; publishedAt?: string }>()
const date = computed(() => formatEditorialDate(props.publishedAt))
const profiles = reactive<Record<number, Author>>({})
const controller = new AbortController()
for (const { id } of props.authors) {
  if (Number.isSafeInteger(id) && id > 0) {
    fetchAuthor(String(id), controller.signal).then(profile => { profiles[id] = profile }).catch(() => {})
  }
}
onScopeDispose(() => controller.abort())
</script>

<template>
  <footer v-if="authors.length || date" class="reader-byline">
    <ul v-if="authors.length">
      <li v-for="(person, index) in authors" :key="index">
        <AvatarImage :src="profiles[person.id]?.avatar" size="portrait"/>
        <div>
        <RouterLink v-if="Number.isSafeInteger(person.id) && person.id > 0" :to="{ name: 'author', params: { id: person.id } }">{{ profiles[person.id]?.name || person.name }}</RouterLink>
        <span v-else>{{ person.name }}</span>
          <p v-if="profiles[person.id]?.role" class="editorial-meta">{{ profiles[person.id]?.role }}</p>
          <p v-if="person.role && person.role !== profiles[person.id]?.role" class="editorial-meta">
            Роль в материале: {{ person.role }}
          </p>
        </div>
      </li>
    </ul>
    <time v-if="date" class="editorial-meta" :datetime="publishedAt">{{ date }}</time>
  </footer>
</template>

<style scoped>
.reader-byline {
  width: min(100%, var(--reader-measure));
  font: var(--type-reader);
  margin-inline: auto;
  min-width: 0;
  overflow-wrap: anywhere;
  display: grid;
  gap: var(--space-3);
}
.reader-byline a { color: var(--color-accent); text-decoration: underline; text-underline-offset: var(--space-1); }
.reader-byline ul { display: flex; flex-wrap: wrap; gap: var(--space-4) var(--space-8); margin: 0; padding: 0; list-style: none; }
/* Preserve the previously effective layout from catalog.css, without its conflict with reader.css. */
.reader-byline li { display: flex; gap: var(--space-3); align-items: center; }
.reader-byline li p { margin: 0; }
</style>
