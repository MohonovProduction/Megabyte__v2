<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import ArticleFigure from '@/components/molecules/ArticleFigure.vue'
import { useSwipe } from '@/composables/useSwipe'
import type { ArticleImage } from '@/types/article'

const props = defineProps<{ images: ArticleImage[] }>()
const frame = ref<HTMLElement>()
const index = ref(0)

function move(step: number) {
  const viewport = frame.value
  const next = index.value + step
  if (!viewport || next < 0 || next >= props.images.length) return
  viewport.scrollTo({ left: next * viewport.clientWidth })
}

function syncIndex() {
  const viewport = frame.value
  if (!viewport?.clientWidth) return
  index.value = Math.round(viewport.scrollLeft / viewport.clientWidth)
}

const swipe = useSwipe(() => move(-1), () => move(1))

function pointerDown(event: PointerEvent) {
  if (event.pointerType === 'mouse') swipe.pointerDown(event)
}

onBeforeUnmount(swipe.cancel)
</script>

<template>
  <section v-if="images.length" class="reader-gallery" aria-label="Галерея фотографий" @keydown.left.self.prevent="move(-1)" @keydown.right.self.prevent="move(1)" tabindex="0">
    <div ref="frame" class="reader-gallery__frame" @scroll.passive="syncIndex"
      @pointerdown="pointerDown" @pointermove="swipe.pointerMove" @dragstart.prevent @click.capture="swipe.suppressClick">
      <div v-for="(image, position) in images" :key="position" class="reader-gallery__slide" :inert="position !== index">
        <ArticleFigure :image="image" />
      </div>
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
