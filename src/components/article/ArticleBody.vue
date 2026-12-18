<script setup lang="ts">
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import EditorialInline from '@/components/atoms/EditorialInline.vue'
import ArticleFigure from '@/components/molecules/ArticleFigure.vue'
import ArticleGallery from '@/components/molecules/ArticleGallery.vue'
import { computed } from 'vue'
import { sanitizeInline } from '@/utils/editorialContent'
import type {ArticleBlock} from '@/types/article'

const props = defineProps<{ blocks: ArticleBlock[] }>()
const headings = computed(() => {
  const occurrences = new Map<string, number>()
  return props.blocks.map(block => {
    if (block.kind !== 'heading') return undefined
    const template = document.createElement('template')
    template.innerHTML = sanitizeInline(block.text)
    const text = template.content.textContent ?? ''
    const slug = text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'heading'
    const number = (occurrences.get(slug) ?? 0) + 1
    occurrences.set(slug, number)
    return `section-${slug}:${number}`
  })
})

function alignment(value?: string) {
  return value === 'center' || value === 'right' ? value : undefined
}
</script>

<template>
  <div class="reader-prose">
    <template v-for="(block, index) in blocks" :key="index">
      <EditorialInline v-if="block.kind === 'paragraph'" tag="p" :text="block.text" :data-align="alignment(block.alignment)"/>
      <AnchorHeading v-else-if="block.kind === 'heading'" :id="headings[index]!" :as="`h${block.level}`" in-gutter>
        <EditorialInline :text="block.text"/>
      </AnchorHeading>
      <ArticleFigure v-else-if="block.kind === 'image'" :image="block.image"/>
      <figure v-else-if="block.kind === 'quote'" class="reader-quote" :data-align="alignment(block.alignment)">
        <EditorialInline tag="blockquote" :text="block.text"/>
        <EditorialInline v-if="block.caption" tag="figcaption" :text="block.caption"/>
      </figure>
      <ArticleGallery v-else :images="block.images"/>
    </template>
  </div>
</template>
