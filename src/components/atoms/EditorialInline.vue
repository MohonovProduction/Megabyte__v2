<script setup lang="ts">
import { computed } from 'vue'
import { sanitizeInline } from '@/utils/editorialContent'

const props = withDefaults(defineProps<{ text: string; tag?: string }>(), { tag: 'span' })
const html = computed(() => sanitizeInline(props.text))
</script>

<template>
  <component :is="tag" v-html="html" />
</template>
