<script setup lang="ts">
import {computed} from 'vue'
import {articlePhoto} from '@/utils/responsiveImage'
import {useReaderPhotoTarget} from '@/composables/useReaderPhotoTarget'
import EditorialInline from '@/components/atoms/EditorialInline.vue'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import type {ArticleImage} from '@/types/article'

const props = defineProps<{ image: ArticleImage }>()
const target = useReaderPhotoTarget()
const preview = computed(() => articlePhoto(props.image.url, props.image.width, target.value))
</script>

<template>
  <figure class="reader-figure">
    <div class="reader-figure__media">
      <DecodedImage :src="preview?.src ?? image.url" :srcset="preview?.srcset" :sizes="preview?.sizes" :fallback-src="preview ? image.url : undefined" :alt="image.alt" :width="image.width" :height="image.height" loading="lazy"/>
    </div>
    <EditorialInline v-if="image.caption" tag="figcaption" :text="image.caption"/>
  </figure>
</template>
