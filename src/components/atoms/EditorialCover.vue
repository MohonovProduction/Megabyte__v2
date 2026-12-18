<script setup lang="ts">
import { ref, watch } from 'vue'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import { vCoverTilt } from '@/directives/coverTilt'

const props = defineProps<{ src?: string; eager?: boolean }>()
const failed = ref(false)
watch(() => props.src, () => { failed.value = false })
</script>

<template>
  <div v-cover-tilt class="editorial-cover" :class="{ 'editorial-cover--empty': !src || failed }">
    <div class="editorial-cover__surface cover-tilt__surface">
      <DecodedImage v-if="src && !failed" :src="src" alt="" :loading="eager ? 'eager' : 'lazy'" @error="failed = true" />
      <slot />
    </div>
  </div>
</template>
