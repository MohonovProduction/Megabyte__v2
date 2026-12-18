<script setup lang="ts">
import EditorialInline from '@/components/atoms/EditorialInline.vue'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import type {ArticleImage} from '@/types/article'

defineProps<{ image: ArticleImage }>()
</script>

<template>
  <figure class="reader-figure">
    <div class="reader-figure__media">
      <DecodedImage :src="image.url" :alt="image.alt" :width="image.width" :height="image.height" loading="lazy"/>
    </div>
    <EditorialInline v-if="image.caption" tag="figcaption" :text="image.caption"/>
  </figure>
</template>
