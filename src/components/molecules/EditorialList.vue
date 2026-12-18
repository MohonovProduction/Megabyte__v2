<script setup lang="ts">
import EditorialSkeleton from '@/components/atoms/EditorialSkeleton.vue'

defineProps<{
  id: string
  gridClass: string
  loading: boolean
  placeholders: number
  variant?: 'paper' | 'episode' | 'article' | 'series'
}>()
// Removed placeholders must release their grid cells before the arriving row paints.
const finishLeave = (_element: Element, done: () => void) => done()
</script>

<template>
  <div class="editorial-list-frame">
    <TransitionGroup :id="id" tag="div" name="editorial-list" @leave="finishLeave" class="editorial-grid" :class="gridClass" :aria-busy="loading">
      <slot />
      <EditorialSkeleton v-for="index in placeholders" :key="`skeleton-${index}`" :variant="variant" :aligned-paper="variant === 'paper'" />
    </TransitionGroup>
  </div>
</template>
