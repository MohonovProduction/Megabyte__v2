<script setup lang="ts">
import AvatarImage from '@/components/atoms/AvatarImage.vue'
import {fetchAuthor} from '@/api/articles'
import type {Author} from '@/types/article'
import {computed, onScopeDispose, reactive} from 'vue'
import type {Contributor} from '@/types/article'
import {formatEditorialDate} from '@/utils/editorialContent'

const props = defineProps<{ authors: Contributor[]; publishedAt?: string }>()
const date = computed(() => formatEditorialDate(props.publishedAt))
const profiles = reactive<Record<number, Author>>({})
const controller = new AbortController()
for (const {id} of props.authors) {
  if (Number.isSafeInteger(id) && id > 0) {
    fetchAuthor(String(id), controller.signal).then(profile => {
      profiles[id] = profile
    }).catch(() => {
    })
  }
}
onScopeDispose(() => controller.abort())
</script>

<template>
  <footer v-if="authors.length || date" class="reader-byline tw:grid tw:gap-3 tw:w-full tw:max-w-reader tw:min-w-0 tw:mx-auto tw:type-reader tw:break-anywhere">
    <ul v-if="authors.length" class="tw:flex tw:flex-wrap tw:gap-x-8 tw:gap-y-4 tw:m-0 tw:p-0 tw:list-none">
      <li v-for="(person, index) in authors" :key="index" class="tw:flex tw:items-center tw:gap-3">
        <AvatarImage :src="profiles[person.id]?.avatar" size="portrait"/>
        <div>
          <RouterLink class="reader-link" v-if="Number.isSafeInteger(person.id) && person.id > 0" :to="{ name: 'author', params: { id: person.id } }">
            {{ profiles[person.id]?.name || person.name }}
          </RouterLink>
          <span v-else>{{ person.name }}</span>
          <p v-if="profiles[person.id]?.role" class="editorial-meta tw:m-0">{{ profiles[person.id]?.role }}</p>
          <p v-if="person.role && person.role !== profiles[person.id]?.role" class="editorial-meta tw:m-0">
            Роль в материале: {{ person.role }}
          </p>
        </div>
      </li>
    </ul>
    <time v-if="date" class="editorial-meta" :datetime="publishedAt">{{ date }}</time>
  </footer>
</template>
