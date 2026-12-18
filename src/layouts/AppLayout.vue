<script setup lang="ts">
import { typographText } from '@/utils/textTypography'
import PodcastPlayer from '@/components/layout/PodcastPlayer.vue'
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
const route = useRoute()
const finishPageLeave = (_element: Element, done: () => void) => done()
const editorial = new Set(['home', 'podcasts', 'podcast', 'newspapers', 'stories', 'about'])
const reader = new Set(['publication', 'author', 'newspaper'])
const theme = computed(() => editorial.has(String(route.name)) ? 'editorial' : reader.has(String(route.name)) ? 'reader' : 'legacy')
const titles: Record<string, string> = { podcasts: 'Подкасты', podcast: 'Серия', newspapers: 'На бумаге', newspaper: 'Выпуск', publication: 'Статья', author: 'Автор', about: 'О нас', stories: 'Большие истории', search: 'Поиск', 'not-found': 'Страница не найдена' }
watch(() => route.fullPath, () => {
  const title = titles[String(route.name)]
  document.title = typographText(title ? title + ' — Мегабайт' : 'Мегабайт Медиа')
}, { immediate: true })
</script>

<template>
  <div class="site-shell" :class="`site-shell--${theme}`">
    <SiteHeader />
    <main>
      <RouterView v-slot="{ Component, route: page }">
        <Transition name="route-page" @leave="finishPageLeave">
          <component :is="Component" :key="page.path" />
        </Transition>
      </RouterView>
    </main>
    <SiteFooter />
    <PodcastPlayer />
  </div>
</template>
