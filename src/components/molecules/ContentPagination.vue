<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import { defaultPageSizes, type PageSize } from '@/composables/useNumberedContent'

const props = withDefaults(defineProps<{ page: number; pages: number; size: PageSize; listId: string; label: string; sizes?: readonly PageSize[]; pending?: boolean }>(), { sizes: () => defaultPageSizes })
defineEmits<{ pageChange: [page: number]; sizeChange: [size: PageSize] }>()

const entries = computed(() => {
  const { page, pages } = props
  if (pages <= 4) return Array.from({ length: pages }, (_, index) => index + 1)

  const visible = new Set([1, page, pages])
  if (page === 1) visible.add(2)
  if (page === pages) visible.add(pages - 1)

  const result: (number | string)[] = []
  let previous = 0
  for (const value of [...visible].sort((a, b) => a - b)) {
    if (value - previous === 2) result.push(previous + 1)
    if (value - previous > 2) result.push(`gap-${value}`)
    result.push(value)
    previous = value
  }
  return result
})
</script>

<template>
  <nav class="content-pagination" :class="{ 'content-pagination--pending': pending }" :inert="pending" :aria-hidden="pending || undefined" :aria-label="`Пагинация — ${label}`">
    <div class="content-pagination__group">
      <button type="button" aria-label="Предыдущая страница" :aria-controls="listId" :disabled="page === 1" @click="$emit('pageChange', page - 1)">
        <AppIcon name="chevron_left" />
      </button>
      <template v-for="entry in entries" :key="entry">
        <button v-if="typeof entry === 'number'" type="button" :aria-label="`Страница ${entry}`" :aria-current="entry === page ? 'page' : undefined" :aria-controls="listId" @click="entry !== page && $emit('pageChange', entry)">{{ entry }}</button>
        <span v-else class="content-pagination__gap" aria-hidden="true">…</span>
      </template>
      <button type="button" aria-label="Следующая страница" :aria-controls="listId" :disabled="page === pages" @click="$emit('pageChange', page + 1)">
        <AppIcon name="chevron_right" />
      </button>
    </div>
    <div class="content-pagination__group" role="group" aria-label="Материалов на странице">
      <button v-for="option in sizes" :key="option" type="button" :aria-label="`Материалов на странице: ${option}`" :aria-pressed="option === size" :aria-controls="listId" @click="$emit('sizeChange', option)">{{ option }}</button>
    </div>
  </nav>
</template>
