<script setup lang="ts">
import {articleCover, paperCover} from '@/utils/responsiveImage'
import {computed, onScopeDispose, ref, watch} from 'vue'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import {coverTokens} from '@/utils/articleAccent'
import {vCoverTilt} from '@/directives/coverTilt'

const props = defineProps<{
  src?: string;
  paper?: boolean;
  article?: 'card' | 'featured';
  aspect?: 'landscape' | 'square';
  eager?: boolean;
  onAccent?: (tokens: ReturnType<typeof coverTokens>) => void
  onImageWidth?: (width?: number) => void
}>()
const failed = ref(false)
const retry = ref(false)
let imageObserver: ResizeObserver | undefined

function clearImageObserver() {
  imageObserver?.disconnect()
  imageObserver = undefined
  props.onImageWidth?.(undefined)
}

onScopeDispose(() => imageObserver?.disconnect())
const preview = computed(() => props.src && !retry.value
    ? props.paper ? paperCover(props.src, 'card') : props.article ? articleCover(props.src, props.article) : undefined
    : undefined)
watch(() => props.src, () => {
  failed.value = false
  retry.value = false
  clearImageObserver()
  props.onAccent?.(undefined)
})

function onLoad(event: Event) {
  const image = event.target as HTMLImageElement
  if (!retry.value && image.isConnected) props.onAccent?.(coverTokens(image))
  if (props.onImageWidth && image.isConnected) {
    imageObserver?.disconnect()
    // Report layout width, not the transformed bounding box during cover tilt.
    // The intrinsic image may be narrower than its reserved paper frame.
    props.onImageWidth(parseFloat(getComputedStyle(image).width) || undefined)
    imageObserver = new ResizeObserver(([entry]) => {
      if (entry?.target === image && image.isConnected) props.onImageWidth?.(entry.contentRect.width || undefined)
    })
    imageObserver.observe(image)
  }
}

function onError() {
  clearImageObserver()
  // A cover may allow display but deny canvas access.
  if (preview.value || (props.onAccent && !retry.value)) retry.value = true
  else failed.value = true
}
</script>

<template>
  <div v-cover-tilt class="editorial-cover tw:relative tw:rounded-card" :class="[aspect === 'square' ? 'tw:aspect-cover-square' : 'tw:aspect-cover-landscape', { 'editorial-cover--empty': !src || failed }]">
    <div class="editorial-cover__surface cover-tilt__surface tw:absolute tw:inset-0 tw:overflow-hidden tw:rounded-inherit">
      <DecodedImage class="tw:w-full tw:h-full tw:object-cover" v-if="src && !failed" :key="String(retry)" :crossorigin="onAccent && !retry ? 'anonymous' : undefined"
                    :sizes="preview?.sizes" :srcset="preview?.srcset" :src="preview?.src ?? src" alt="" :loading="eager ? 'eager' : 'lazy'" @load="onLoad" @error="onError"/>
      <slot/>
    </div>
  </div>
</template>
