<script setup lang="ts">
import AppIcon from '../atoms/AppIcon.vue'
defineProps<{ label: string }>()
const value = defineModel<string>({ required: true })
</script>
<template>
  <label class="catalog-search">
    <AppIcon name="search"/>
    <input v-model="value" type="search" :placeholder="label" :aria-label="label"/>
  </label>
</template>
<style scoped>
.catalog-search { display:flex; align-items:center; gap:var(--space-2); background:var(--color-cover-placeholder); border-radius:var(--radius-pill); padding-inline:var(--space-4); min-height:var(--size-tap); }
input { flex:1; width:0; background:transparent; color:var(--color-ink); border:0; font:var(--type-body); outline:none }
input::placeholder { color:var(--color-muted) }
.catalog-search:focus-within { outline:var(--focus-width) solid var(--color-accent) }
</style>
