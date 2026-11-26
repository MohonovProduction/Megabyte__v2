<script setup lang="ts">
defineProps<{ count: number; current: number; label: string; className?: string }>()
defineEmits<{ select: [index: number] }>()
</script>

<template>
  <div :class="className" role="tablist" :aria-label="label">
    <button v-for="index in count" :key="index" type="button" :class="{ active: current === index - 1 }" :aria-label="`Слайд ${index}`" :aria-selected="current === index - 1" role="tab" @click="$emit('select', index - 1)"></button>
  </div>
</template>
