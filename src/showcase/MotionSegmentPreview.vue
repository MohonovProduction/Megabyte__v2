<script setup lang="ts">
import { ref } from 'vue'
import SegmentedControl from '@/components/molecules/SegmentedControl.vue'

const options = [
  { value: 'single', label: 'Одна страница', icon: 'article' },
  { value: 'spread', label: 'Две страницы', icon: 'menu_book' },
  { value: 'flip', label: 'Перелистывание', icon: 'auto_stories' },
]
const selected = ref('single')
</script>

<template>
  <!-- Production component reads the active comparison scope's CSS tokens. -->
  <SegmentedControl v-model="selected" class="tw:justify-self-start"
                    label="Motion: режим PDF" variant="icons" :options="options"/>
</template>
