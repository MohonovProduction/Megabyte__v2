<script setup lang="ts">
import { ref } from 'vue'
import AppIcon from '../atoms/AppIcon.vue'
defineProps<{ label: string; variant?: 'catalog' | 'header' }>()
const input = ref<HTMLInputElement>()
defineExpose({ focus: () => input.value?.focus({ preventScroll: true }) })
const value = defineModel<string>({ required: true })
</script>
<template>
  <label class="catalog-search" :class="{ 'catalog-search--header': variant === 'header' }">
    <AppIcon name="search" :size="variant === 'header' ? 'search' : 'md'"/>
    <input ref="input" v-model="value" type="search" :placeholder="label" :aria-label="label"/>
  </label>
</template>
<style scoped>
.catalog-search { display:flex; align-items:center; gap:var(--space-2); background:var(--color-cover-placeholder); border-radius:var(--radius-pill); padding-inline:var(--space-4); min-height:var(--size-tap); }
input { flex:1; width:0; background:transparent; color:var(--color-ink); border:0; font:var(--type-body); outline:none }
input::placeholder { color:var(--color-muted) }
.catalog-search:focus-within { outline:var(--focus-width) solid var(--color-accent) }
.catalog-search--header { background: transparent; padding-inline: var(--space-1); min-inline-size: 0; min-block-size: var(--header-nav-target); }
.catalog-search--header input { font: var(--type-nav-search); }
</style>
