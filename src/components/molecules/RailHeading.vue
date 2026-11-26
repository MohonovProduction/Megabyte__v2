<script setup lang="ts">
defineProps<{ title: string; meta?: string }>()
</script>

<template>
  <div class="rail-title"><strong>{{ title }}</strong><span v-if="meta">{{ meta }}</span></div>
</template>
