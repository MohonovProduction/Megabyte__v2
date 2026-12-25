<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { avatarImage, type AvatarSize } from '@/utils/responsiveImage'
import DecodedImage from './DecodedImage.vue'
import AppIcon from './AppIcon.vue'

const props = defineProps<{ src?: string; size: AvatarSize }>()
const state = ref<'preview' | 'original' | 'failed'>('preview')
watch(() => props.src, () => { state.value = 'preview' })
const preview = computed(() => props.src && state.value === 'preview'
  ? avatarImage(props.src, props.size)
  : undefined)
</script>

<template>
  <DecodedImage v-if="src && state !== 'failed'" :key="src + state" alt="" loading="lazy"
                :sizes="preview?.sizes" :srcset="preview?.srcset" :src="preview?.src ?? src"
                @error="state = preview ? 'original' : 'failed'"/>
  <AppIcon v-else name="person"/>
</template>
