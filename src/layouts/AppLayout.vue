<script setup lang="ts">
import PodcastPlayer from '@/components/layout/PodcastPlayer.vue'
import { watch } from 'vue'
import { useRoute } from 'vue-router'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
const route = useRoute()
const titles: Record<string, string> = { podcasts: 'Подкасты', podcast: 'Серия', newspapers: 'На бумаге', newspaper: 'Выпуск', publication: 'Статья', author: 'Автор', about: 'О нас', search: 'Поиск', 'not-found': 'Страница не найдена' }
watch(() => route.fullPath, () => {
  const title = titles[String(route.name)]
  document.title = title ? title + ' — Мегабайт' : 'Мегабайт Медиа'
}, { immediate: true })
</script>

<template>
  <div class="site-shell">
    <SiteHeader />
    <main><RouterView /></main>
    <SiteFooter />
    <PodcastPlayer />
  </div>
</template>
