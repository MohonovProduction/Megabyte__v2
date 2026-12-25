<script setup lang="ts" generic="T extends string | number | boolean">
import BaseChip from '@/components/atoms/BaseChip.vue'
const props = defineProps<{ label: string; options: { value: T; label: string; disabled?: boolean }[] }>()
const model = defineModel<T>({ required: true })
</script>
<template>
  <div class="segmented-control switches" role="group" :aria-label="props.label">
    <BaseChip v-for="option in options" :key="String(option.value)" variant="segment" :label="option.label"
              :active="model === option.value" :disabled="option.disabled" @select="model = option.value"/>
  </div>
</template>
<style scoped>
.segmented-control { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
</style>
