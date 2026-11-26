<script setup lang="ts">
defineProps<{ href: string; image: string; title: string }>()
</script>

<template>
  <a :href="href"><img :src="image" :alt="title" loading="lazy" /><h3>{{ title }}</h3></a>
</template>
