<script setup lang="ts">
import EditorialCover from '@/components/atoms/EditorialCover.vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

defineProps<{ title: string; cover?: string; to?: RouteLocationRaw; href?: string; meta?: string; paper?: boolean }>()
</script>

<template>
  <component :is="to ? RouterLink : 'a'" v-bind="to ? { to } : { href }" class="editorial-card" :class="{ 'editorial-card--paper': paper }">
    <EditorialCover :src="cover" :paper="paper" />
    <div class="editorial-card__copy">
      <h3 class="editorial-card__title">{{ title }}</h3>
      <span v-if="meta" class="editorial-meta">{{ meta }}</span>
    </div>
  </component>
</template>
