<script setup lang="ts">
import {ref} from 'vue'
import EditorialCover from '@/components/atoms/EditorialCover.vue'
import {RouterLink, type RouteLocationRaw} from 'vue-router'

defineProps<{ title: string; cover?: string; to?: RouteLocationRaw; href?: string; meta?: string; paper?: boolean; alignCoverCopy?: boolean; variant?: 'featured' | 'text'; description?: string; headingLevel?: 'h1' | 'h2' | 'h3'; headingId?: string }>()
const coverWidth = ref<number>()
function setCoverWidth(width?: number) {
  coverWidth.value = width
}
</script>

<template>
  <component :is="to ? RouterLink : 'a'" v-bind="to ? { to } : { href }" class="editorial-card tw:grid tw:grid-cols-1 tw:min-w-0 tw:content-start" :class="[paper ? 'editorial-card--paper tw:gap-2' : variant === 'featured' ? 'editorial-card--featured tw:gap-4' : variant === 'text' ? 'editorial-card--text tw:gap-3' : 'tw:gap-3', { 'editorial-card--paper-archive': paper && alignCoverCopy }]">
    <EditorialCover v-if="variant !== 'text'" :eager="variant === 'featured'" :src="cover" :paper="paper" :on-image-width="paper && alignCoverCopy ? setCoverWidth : undefined"/>
    <div class="editorial-card__copy tw:grid tw:min-w-0"
         :class="[paper ? 'tw:gap-1' : variant === 'featured' ? 'tw:gap-4' : 'tw:gap-2', paper && alignCoverCopy ? 'tw:justify-self-center tw:w-full tw:max-w-full tw:text-left' : undefined]"
         :style="paper && alignCoverCopy && coverWidth ? {width: `${coverWidth}px`} : undefined">
      <component :is="headingLevel ?? 'h3'" :id="headingId" class="editorial-card__title">{{ title }}</component>
      <p v-if="description">{{ description }}</p>
      <span v-if="meta" class="editorial-meta">{{ meta }}</span>
    </div>
  </component>
</template>
