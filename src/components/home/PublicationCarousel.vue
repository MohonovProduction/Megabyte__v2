<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref} from 'vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import CarouselDots from '@/components/molecules/CarouselDots.vue'
import RailHeading from '@/components/molecules/RailHeading.vue'
import {useSwipe} from '@/composables/useSwipe'

interface Slide {
  image: string;
  alt: string
}

const props = defineProps<{ title: string; archiveTo: string; slides: Slide[] }>()
const current = ref(0)
const root = ref<HTMLElement | null>(null)
const nudging = ref(false)
let observer: IntersectionObserver | undefined

function go(index: number) {
  current.value = (index + props.slides.length) % props.slides.length
}

const {
  dragging,
  dragOffset,
  pointerDown,
  pointerMove,
  pointerUp,
  pointerCancel
} = useSwipe(() => go(current.value - 1), () => go(current.value + 1))

onMounted(() => {
  observer = new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting) {
      nudging.value = true
      window.setTimeout(() => {
        nudging.value = false
      }, 850)
      observer?.disconnect()
    }
  }, {threshold: .65})
  if (root.value) observer.observe(root.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <section ref="root" class="rail-card publication-carousel">
    <RailHeading :title="title" meta="Листайте"/>
    <div class="publication-carousel__viewport" @pointerdown="pointerDown" @pointermove="pointerMove" @pointerup="pointerUp" @pointercancel="pointerCancel">
      <div class="publication-carousel__track" :class="{ nudging, dragging }" :style="{ transform: `translateX(calc(-${current * 100}% + ${dragOffset}px))` }">
        <img v-for="slide in slides" :key="slide.image + slide.alt" :src="slide.image" :alt="slide.alt"/>
      </div>
    </div>
    <CarouselDots class-name="carousel-dots" :label="`${title}: выбор выпуска`" :count="slides.length" :current="current" @select="go"/>
    <RouterLink class="rail-cta" :to="archiveTo">Все {{ title.toLowerCase() }}
      <AppIcon name="arrow_forward"/>
    </RouterLink>
  </section>
</template>
