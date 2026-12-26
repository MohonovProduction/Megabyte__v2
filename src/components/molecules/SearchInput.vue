<script setup lang="ts">
import {ref} from 'vue'
import AppIcon from '../atoms/AppIcon.vue'

defineProps<{ label: string; variant?: 'catalog' | 'header' }>()
const input = ref<HTMLInputElement>()
defineExpose({focus: () => input.value?.focus({preventScroll: true})})
const value = defineModel<string>({required: true})
</script>
<template>
  <label class="catalog-search tw:flex tw:items-center tw:gap-2 tw:rounded-pill" :class="variant === 'header' ? 'catalog-search--header tw:bg-transparent tw:px-1 tw:min-w-0 tw:min-h-tap' : 'tw:bg-control tw:px-4 tw:min-h-tap'">
    <AppIcon name="search" :size="variant === 'header' ? 'search' : 'md'"/>
    <input class="tw:flex-1 tw:w-0 tw:bg-transparent tw:text-primary tw:no-border tw:type-body" ref="input" v-model="value" type="search" :placeholder="label" :aria-label="label"/>
  </label>
</template>
<style scoped>
input {
  outline: none
}

input::placeholder {
  color: var(--text-muted)
}

.catalog-search:focus-within {
  outline: var(--focus-width) solid var(--focus-color)
}

.catalog-search--header {
  min-block-size: var(--header-nav-target);
}

/* Keep the ring inside the rounded header, which clips overflowing content. */
.catalog-search--header:focus-within {
  outline-offset: calc(-1 * var(--focus-width));
}

.catalog-search--header input {
  font: var(--type-nav-search);
}
</style>
