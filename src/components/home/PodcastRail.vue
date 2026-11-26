<script setup lang="ts">
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { usePlayerStore } from '@/stores/player'
import type { Podcast } from '@/types/content'
import AppIcon from '@/components/atoms/AppIcon.vue'
import RailHeading from '@/components/molecules/RailHeading.vue'

const store = usePlayerStore()
const { listenedIds, playing, current } = storeToRefs(store)
const podcasts: (Podcast & { image: string })[] = [
  { id: 3, title: 'Цифра Будущего', subtitle: 'Новый выпуск', image: 'https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fimages%2Fpodcasts%2Fcovers%2Ffin.png&w=128&q=72' },
  { id: 4, title: 'Регулярное письмо', subtitle: 'Новый выпуск', image: 'https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fimages%2Fpodcasts%2Fcovers%2Fpismo.jpg&w=128&q=72' },
  { id: 5, title: 'In my Room', subtitle: 'Новый выпуск', image: 'https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fimages%2Fpodcasts%2Fcovers%2F2.jpg&w=128&q=72' },
]

onMounted(store.hydrate)
</script>

<template>
  <section class="rail-card podcast-rail">
    <RailHeading title="Подкасты" meta="3 новых" />
    <button v-for="podcast in podcasts" :key="podcast.id" class="pod-row" :class="{ listened: listenedIds.includes(podcast.id) }" @click="store.toggle(podcast)">
      <img :src="podcast.image" :alt="podcast.title" /><span>{{ podcast.title }}<small v-if="listenedIds.includes(podcast.id)">Прослушано</small></span><b><AppIcon :name="playing && current?.id === podcast.id ? 'pause' : 'play_arrow'" :size="16" filled /></b>
    </button>
    <div v-if="listenedIds.length" class="listened-summary">Прослушано выпусков: {{ listenedIds.length }}</div>
    <a class="rail-cta rail-cta--music" href="https://music.yandex.ru/search?text=%D0%9C%D0%B5%D0%B3%D0%B0%D0%B1%D0%B0%D0%B9%D1%82%20%D0%9C%D0%B5%D0%B4%D0%B8%D0%B0" target="_blank" rel="noreferrer">Все подкасты на Яндекс Музыке <AppIcon name="north_east" /></a>
  </section>
</template>
