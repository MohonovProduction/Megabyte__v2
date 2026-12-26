<script setup lang="ts">
import {onBeforeUnmount, ref, watchPostEffect} from 'vue'
import ArticleFigure from '@/components/molecules/ArticleFigure.vue'
import {useSwipe} from '@/composables/useSwipe'
import type {ArticleImage} from '@/types/article'

const props = defineProps<{ images: ArticleImage[] }>()
const frame = ref<HTMLElement>()
const index = ref(0)

const controls = ref<HTMLElement>()
const photoSize = ref({width: 0, height: 0})

// The photograph can be shorter than its frame, and captions sit outside it.
watchPostEffect((cleanup) => {
  const image = frame.value?.children[index.value]?.querySelector('img')
  if (!image || !controls.value) return
  const observer = new ResizeObserver(() => {
    photoSize.value = {width: image.offsetWidth, height: image.offsetHeight}
  })
  observer.observe(image)
  cleanup(() => observer.disconnect())
})

function select(next: number) {
  const viewport = frame.value
  if (!viewport || next < 0 || next >= props.images.length) return
  viewport.scrollTo({left: next * viewport.clientWidth})
}

function move(step: number) {
  select(index.value + step)
}

function navigate(event: KeyboardEvent, step: number) {
  const dots = controls.value
  if (!dots || !(event.target instanceof HTMLElement)) return
  const next = Array.from(dots.children).indexOf(event.target) + step
  const button = dots.children[next] as HTMLButtonElement | undefined
  if (!button) return
  button.focus({preventScroll: true})
  select(next)
}

function syncIndex() {
  const viewport = frame.value
  if (!viewport?.clientWidth) return
  const next = Math.max(0, Math.min(props.images.length - 1, Math.round(viewport.scrollLeft / viewport.clientWidth)))
  if (next === index.value) return
  index.value = next
}

watchPostEffect(() => {
  const dots = controls.value
  const dot = dots?.children[index.value] as HTMLElement | undefined
  if (photoSize.value.width && dots && dot && dots.scrollWidth > dots.clientWidth) {
    dots.scrollTo({left: dot.offsetLeft + dot.offsetWidth / 2 - dots.clientWidth / 2})
  }
})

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
        <ArticleFigure :image="image"/>
      </div>
    </div>
    <div v-if="images.length > 1" ref="controls" class="reader-gallery__controls"
         :style="{ '--photo-height': photoSize.height + 'px', '--photo-width': photoSize.width + 'px' }" role="group" aria-label="Выбор фотографии"
         @keydown.left.prevent="navigate($event, -1)" @keydown.right.prevent="navigate($event, 1)">
      <button v-for="(_, position) in images" :key="position" type="button"
              :aria-label="`Фото ${position + 1} из ${images.length}`" :aria-current="position === index || undefined"
              @click="select(position)"/>
    </div>
    <span v-if="images.length > 1" class="sr-only" role="status">Фото {{ index + 1 }} из {{ images.length }}</span>
  </section>
</template>
