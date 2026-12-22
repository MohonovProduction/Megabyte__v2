<script setup lang="ts">
import { ref, watch } from 'vue'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import { coverTokens } from '@/utils/articleAccent'
import { vCoverTilt } from '@/directives/coverTilt'

const props = defineProps<{ src?: string; eager?: boolean; onAccent?: (tokens: ReturnType<typeof coverTokens>) => void }>()
const failed = ref(false)
const retry = ref(false)
watch(() => props.src, () => {
  failed.value = false
  retry.value = false
  props.onAccent?.(undefined)
})

function onLoad(event: Event) {
  const image = event.target as HTMLImageElement
  if (!retry.value && image.isConnected) props.onAccent?.(coverTokens(image))
}

function onError() {
  // A cover may allow display but deny canvas access.
  if (props.onAccent && !retry.value) retry.value = true
  else failed.value = true
}
</script>

<template>
  <div v-cover-tilt class="editorial-cover" :class="{ 'editorial-cover--empty': !src || failed }">
    <div class="editorial-cover__surface cover-tilt__surface">
      <DecodedImage v-if="src && !failed" :key="String(retry)" :crossorigin="onAccent && !retry ? 'anonymous' : undefined"
                    :src="src" alt="" :loading="eager ? 'eager' : 'lazy'" @load="onLoad" @error="onError" />
      <slot />
    </div>
  </div>
</template>
