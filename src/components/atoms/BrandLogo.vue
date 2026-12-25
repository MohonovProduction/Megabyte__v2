<script setup lang="ts">
defineProps<{ alt: string }>()
const logo = import.meta.env.BASE_URL + 'mb-logo.svg'
</script>

<template>
  <img :src="logo" :alt="alt"/>
</template>

<style scoped>
img { filter: brightness(0); }
</style>
