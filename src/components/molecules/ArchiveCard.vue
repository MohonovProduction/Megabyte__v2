<script setup lang="ts">
import EditorialCover from '@/components/atoms/EditorialCover.vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

defineProps<{ title: string; cover?: string; to?: RouteLocationRaw; href?: string; meta?: string; paper?: boolean }>()
</script>

<template>
  <component :is="to ? RouterLink : 'a'" v-bind="to ? { to } : { href }" class="editorial-card tw:grid tw:gap-3 tw:min-w-0 tw:content-start" :class="{ 'editorial-card--paper': paper }">
    <EditorialCover :src="cover" :paper="paper" />
    <div class="editorial-card__copy tw:grid tw:gap-2 tw:min-w-0">
      <h3 class="editorial-card__title">{{ title }}</h3>
      <span v-if="meta" class="editorial-meta">{{ meta }}</span>
    </div>
  </component>
</template>
