<script setup lang="ts" generic="T extends string | number | boolean">
import BaseChip from '@/components/atoms/BaseChip.vue'
const props = defineProps<{ label: string; options: { value: T; label: string; disabled?: boolean }[] }>()
const model = defineModel<T>({ required: true })
</script>
<template>
  <div class="segmented-control switches tw:flex tw:flex-wrap tw:items-center tw:gap-2" role="group" :aria-label="props.label">
    <BaseChip v-for="option in options" :key="String(option.value)" variant="segment" :label="option.label"
              :active="model === option.value" :disabled="option.disabled" @select="model = option.value"/>
  </div>
</template>
