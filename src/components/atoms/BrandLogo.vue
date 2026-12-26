<script setup lang="ts">
withDefaults(defineProps<{ alt: string; tone?: 'dark' | 'light' }>(), { tone: 'dark' })
const logo = import.meta.env.BASE_URL + 'mb-logo.svg'
</script>

<template>
  <img class="tw:brightness-0" :src="logo" :alt="alt" :class="{ 'brand-logo--light tw:invert': tone === 'light' }"/>
</template>
