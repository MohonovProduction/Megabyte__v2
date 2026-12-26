<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {avatarImage, type AvatarSize} from '@/utils/responsiveImage'
import DecodedImage from './DecodedImage.vue'
import AppIcon from './AppIcon.vue'

const props = defineProps<{ src?: string; size: AvatarSize }>()
const sizeClasses: Record<AvatarSize, string> = {
  chip: 'tw:w-6 tw:rounded-pill', option: 'tw:w-8 tw:rounded-pill',
  portrait: 'tw:w-12 tw:rounded-pill', profile: 'tw:w-author-avatar tw:rounded-card',
}
const state = ref<'preview' | 'original' | 'failed'>('preview')
watch(() => props.src, () => {
  state.value = 'preview'
})
const preview = computed(() => props.src && state.value === 'preview'
    ? avatarImage(props.src, props.size)
    : undefined)
</script>

<template>
  <span class="avatar-image tw:inline-grid tw:place-items-center tw:flex-none tw:aspect-cover-square tw:overflow-hidden tw:text-muted tw:bg-skeleton" :class="[`avatar-image--${size}`, sizeClasses[size]]" aria-hidden="true">
    <DecodedImage class="tw:w-full tw:h-full tw:object-cover" v-if="src && state !== 'failed'" :key="src + state" alt="" loading="lazy"
                  :sizes="preview?.sizes" :srcset="preview?.srcset" :src="preview?.src ?? src"
                  @error="state = preview ? 'original' : 'failed'"/>
    <AppIcon v-else name="person" :size="size === 'chip' ? 'sm' : size === 'profile' ? 'xl' : 'md'"/>
  </span>
</template>
