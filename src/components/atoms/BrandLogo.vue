<script setup lang="ts">
defineProps<{ alt: string }>()
</script>

<template>
  <img src="https://megabyte-media.storage.yandexcloud.net/images/general/mb-logo.svg" :alt="alt"/>
</template>

<style scoped>
img { filter: brightness(0); }
</style>
