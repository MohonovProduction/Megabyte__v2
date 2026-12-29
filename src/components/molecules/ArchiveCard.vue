<script setup lang="ts">
import {ref} from 'vue'
import EditorialCover from '@/components/atoms/EditorialCover.vue'
import {RouterLink, type RouteLocationRaw} from 'vue-router'

defineProps<{ title: string; cover?: string; to?: RouteLocationRaw; href?: string; meta?: string; paper?: boolean; alignCoverCopy?: boolean }>()
const coverWidth = ref<number>()
function setCoverWidth(width?: number) {
  coverWidth.value = width
}
</script>

<template>
  <component :is="to ? RouterLink : 'a'" v-bind="to ? { to } : { href }" class="editorial-card tw:grid tw:min-w-0 tw:content-start" :class="[paper ? 'editorial-card--paper tw:gap-2' : 'tw:gap-3', { 'editorial-card--paper-archive': paper && alignCoverCopy }]">
    <EditorialCover :src="cover" :paper="paper" :on-image-width="paper && alignCoverCopy ? setCoverWidth : undefined"/>
    <div class="editorial-card__copy tw:grid tw:min-w-0"
         :class="[paper ? 'tw:gap-1' : 'tw:gap-2', paper && alignCoverCopy ? 'tw:justify-self-center tw:w-full tw:max-w-full tw:text-left' : undefined]"
         :style="paper && alignCoverCopy && coverWidth ? {width: `${coverWidth}px`} : undefined">
      <h3 class="editorial-card__title">{{ title }}</h3>
      <span v-if="meta" class="editorial-meta">{{ meta }}</span>
    </div>
  </component>
</template>
