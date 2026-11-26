<script setup lang="ts">
import { ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useSwipe } from '@/composables/useSwipe'

const slides = [
  { id: 5976, title: 'Кино для философа', image: 'https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fimages%2Fpost%2Fbanners%2F54%25D0%25BA%25D0%25B8%25D0%25BD%25D0%25BE.png&w=1920&q=72' },
  { id: 5968, title: 'Попробовать Север на вкус', image: 'https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fimages%2Fpost%2Fbanners%2F55%25D0%25B7%25D0%25B5%25D0%25BC%25D0%25BB%25D1%258F_%25D1%2584%25D0%25B8.png&w=1920&q=72' },
  { id: 5764, title: 'Поэзия намёков', image: 'https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fimages%2Fpost%2Fbanners%2F56_%25D0%25BF%25D0%25BE%25D1%258D%25D0%25B7%25D0%25B8%25D1%258F.png&w=1920&q=72' },
  { id: 5765, title: 'Знаки цифрового мира', image: 'https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fimages%2Fpost%2Fbanners%2F57%25D0%25B7%25D0%25BD%25D0%25B0%25D0%25BA%25D0%25B8%25D1%2586%25D0%25B8%25D1%2584%25D1%2580%25D1%258B.png&w=1920&q=72' },
]
const current = ref(0)
function go(index: number) { current.value = (index + slides.length) % slides.length }
const { dragging, dragOffset, pointerDown, pointerMove, pointerUp, pointerCancel } = useSwipe(() => go(current.value - 1), () => go(current.value + 1), 60)
</script>

<template>
  <section class="hero container" aria-label="Главные материалы">
    <div class="hero__viewport" @pointerdown="pointerDown" @pointermove="pointerMove" @pointerup="pointerUp" @pointercancel="pointerCancel">
      <div class="hero__track" :class="{ dragging }" :style="{ transform: `translateX(calc(-${current * 100}% + ${dragOffset}px))` }">
        <RouterLink v-for="slide in slides" :key="slide.id" :to="`/publication/${slide.id}`" class="hero__slide"><img :src="slide.image" :alt="slide.title" /></RouterLink>
      </div>
    </div>
    <div class="hero__controls"><strong>Главное</strong><span>{{ current + 1 }} / {{ slides.length }}</span><div class="hero__dots"><button v-for="(_, index) in slides" :key="index" :class="{ active: current === index }" :aria-label="`Слайд ${index + 1}`" @click="go(index)"></button></div><button aria-label="Предыдущий слайд" @click="go(current - 1)"><AppIcon name="arrow_back" /></button><button aria-label="Следующий слайд" @click="go(current + 1)"><AppIcon name="arrow_forward" /></button></div>
  </section>
</template>
