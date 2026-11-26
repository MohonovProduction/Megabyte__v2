<script setup lang="ts">
defineProps<{ active?: boolean; label: string }>()
defineEmits<{ select: [] }>()
</script>

<template>
  <button type="button" :class="{ active }" :aria-pressed="active" @click="$emit('select')">{{ label }}</button>
</template>
