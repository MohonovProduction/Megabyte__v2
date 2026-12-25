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
  <span class="avatar-image" :class="`avatar-image--${size}`" aria-hidden="true">
    <DecodedImage v-if="src && state !== 'failed'" :key="src + state" alt="" loading="lazy"
                  :sizes="preview?.sizes" :srcset="preview?.srcset" :src="preview?.src ?? src"
                  @error="state = preview ? 'original' : 'failed'"/>
    <AppIcon v-else name="person" :size="size === 'chip' ? 'sm' : size === 'profile' ? 'xl' : 'md'"/>
  </span>
</template>

<style scoped>
.avatar-image {
  display: inline-grid;
  place-items: center;
  flex: none;
  inline-size: var(--avatar-size);
  aspect-ratio: var(--cover-square);
  border-radius: var(--radius-pill);
  overflow: hidden;
  color: var(--text-muted);
  background: var(--surface-skeleton);
}
.avatar-image--chip { --avatar-size: var(--space-6); }
.avatar-image--option { --avatar-size: var(--space-8); }
.avatar-image--portrait { --avatar-size: var(--space-12); }
.avatar-image--profile { --avatar-size: var(--author-avatar-size); border-radius: var(--radius-card); }
.avatar-image img { inline-size: 100%; block-size: 100%; object-fit: cover; }
</style>
