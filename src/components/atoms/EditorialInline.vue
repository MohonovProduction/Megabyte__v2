<script setup lang="ts">
import { computed } from 'vue'
import { sanitizeInline } from '@/utils/editorialContent'

const props = withDefaults(defineProps<{ text: string; tag?: 'span' | 'p' | 'blockquote' | 'figcaption' }>(), { tag: 'span' })
const html = computed(() => sanitizeInline(props.text))
</script>

<template>
  <p v-if="tag === 'p'" v-html="html" />
  <blockquote v-else-if="tag === 'blockquote'" v-html="html" />
  <figcaption v-else-if="tag === 'figcaption'" v-html="html" />
  <span v-else v-html="html" />
</template>
