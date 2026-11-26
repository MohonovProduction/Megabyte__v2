<script setup lang="ts">
defineProps<{ title: string; count?: number | string }>()
</script>

<template>
  <div class="section-heading"><h2>{{ title }}</h2><span v-if="count !== undefined">{{ count }}</span><slot /></div>
</template>
