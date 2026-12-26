<script setup lang="ts">
import DialogSheet from './DialogSheet.vue'

defineProps<{ label: string; opener?: HTMLElement }>()
defineEmits<{ close: [] }>()
</script>
<template>
  <DialogSheet :label="label" :opener="opener" auto-open variant="filter" @close="$emit('close')">
    <slot/>
  </DialogSheet>
</template>
