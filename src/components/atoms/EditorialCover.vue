<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{ src?: string; eager?: boolean }>()
const failed = ref(false)
watch(() => props.src, () => { failed.value = false })
</script>

<template>
  <div class="editorial-cover" :class="{ 'editorial-cover--empty': !src || failed }">
    <img v-if="src && !failed" :src="src" alt="" :loading="eager ? 'eager' : 'lazy'" @error="failed = true" />
    <slot />
  </div>
</template>
