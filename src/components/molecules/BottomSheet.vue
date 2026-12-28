<script setup lang="ts">
import {ref} from 'vue'
import DialogSheet from './DialogSheet.vue'

defineProps<{ label: string; opener?: HTMLElement }>()
defineEmits<{ close: [] }>()
const sheet = ref<InstanceType<typeof DialogSheet>>()
defineExpose({open: (opener?: HTMLElement) => sheet.value?.open(opener)})
</script>
<template>
  <DialogSheet ref="sheet" :label="label" :opener="opener" auto-open variant="filter" @after-close="$emit('close')">
    <slot/>
  </DialogSheet>
</template>
