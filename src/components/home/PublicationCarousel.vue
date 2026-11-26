<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

interface Slide { image: string; alt: string }
const props = defineProps<{ title: string; archiveTo: string; slides: Slide[] }>()
const current = ref(0)
const root = ref<HTMLElement | null>(null)
const nudging = ref(false)
let touchX = 0
let observer: IntersectionObserver | undefined

function go(index: number) { current.value = (index + props.slides.length) % props.slides.length }
function touchStart(event: TouchEvent) { touchX = event.touches[0]?.clientX ?? 0 }
function touchEnd(event: TouchEvent) {
  const end = event.changedTouches[0]?.clientX ?? touchX
  if (Math.abs(end - touchX) > 35) go(current.value + (end < touchX ? 1 : -1))
}

onMounted(() => {
  observer = new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting) {
      nudging.value = true
      window.setTimeout(() => { nudging.value = false }, 850)
      observer?.disconnect()
    }
  }, { threshold: .65 })
  if (root.value) observer.observe(root.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <section ref="root" class="rail-card publication-carousel" @touchstart.passive="touchStart" @touchend.passive="touchEnd">
    <div class="rail-title"><strong>{{ title }}</strong><span>Листайте</span></div>
    <div class="publication-carousel__viewport">
      <div class="publication-carousel__track" :class="{ nudging }" :style="{ transform: `translateX(-${current * 100}%)` }">
        <img v-for="slide in slides" :key="slide.image + slide.alt" :src="slide.image" :alt="slide.alt" />
      </div>
    </div>
    <div class="carousel-dots" role="tablist" :aria-label="`${title}: выбор выпуска`"><button v-for="(_, index) in slides" :key="index" :class="{ active: current === index }" :aria-label="`Выпуск ${index + 1}`" @click="go(index)"></button></div>
    <RouterLink class="rail-cta" :to="archiveTo">Все {{ title.toLowerCase() }} <span>→</span></RouterLink>
  </section>
</template>
