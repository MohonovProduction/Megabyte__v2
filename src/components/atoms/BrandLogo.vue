<script setup lang="ts">
withDefaults(defineProps<{ alt: string; tone?: 'dark' | 'light' }>(), { tone: 'dark' })
const logo = import.meta.env.BASE_URL + 'mb-logo.svg'
</script>

<template>
  <img :src="logo" :alt="alt" :class="{ 'brand-logo--light': tone === 'light' }"/>
</template>

<style scoped>
img { filter: brightness(0); }
/* Use the same monochrome mark on dark surfaces, without duplicating the SVG. */
.brand-logo--light { filter: brightness(0) invert(1); }
</style>
