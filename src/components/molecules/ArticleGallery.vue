<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import ArticleFigure from '@/components/molecules/ArticleFigure.vue'
import { useSwipe } from '@/composables/useSwipe'
import type { ArticleImage } from '@/types/article'

const props = defineProps<{ images: ArticleImage[] }>()
const index = ref(0)
const image = computed(() => props.images[index.value])

function move(step: number) {
  index.value = Math.max(0, Math.min(props.images.length - 1, index.value + step))
}

const swipe = useSwipe(() => move(-1), () => move(1))
onBeforeUnmount(swipe.cancel)
</script>

<template>
  <section v-if="image" class="reader-gallery" aria-label="Галерея фотографий" @keydown.left.self.prevent="move(-1)" @keydown.right.self.prevent="move(1)" tabindex="0">
    <div class="reader-gallery__frame" @pointerdown="swipe.pointerDown" @pointermove="swipe.pointerMove" @dragstart.prevent @click.capture="swipe.suppressClick">
      <ArticleFigure :key="index" :image="image" />
    </div>
    <div v-if="images.length > 1" class="reader-gallery__controls">
      <button class="editorial-button" type="button" aria-label="Предыдущий кадр" :aria-disabled="index === 0" @click="move(-1)">
        <AppIcon name="chevron_left" />
      </button>
      <span class="editorial-meta" role="status">{{ index + 1 }} / {{ images.length }}</span>
      <button class="editorial-button" type="button" aria-label="Следующий кадр" :aria-disabled="index === images.length - 1" @click="move(1)">
        <AppIcon name="chevron_right" />
      </button>
    </div>
  </section>
</template>
