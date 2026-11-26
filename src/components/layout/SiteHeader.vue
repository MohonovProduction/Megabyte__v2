<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import SocialIcon from '@/components/ui/SocialIcon.vue'

const router = useRouter()
const searchOpen = ref(false)
const query = ref('')
const searchInput = ref<HTMLInputElement | null>(null)

const links = [
  { to: '/', label: 'Статьи', icon: 'article' },
  { to: '/podcasts', label: 'Подкасты', icon: 'podcasts' },
  { to: '/newspapers', label: 'На бумаге', icon: 'newspaper' },
  { href: 'https://story.mbradio.ru', label: 'Истории', icon: 'auto_stories' },
  { to: '/about', label: 'О нас', icon: 'info' },
]

async function openSearch() {
  searchOpen.value = true
  await nextTick()
  searchInput.value?.focus()
}

function closeSearch() {
  searchOpen.value = false
  query.value = ''
}

function submitSearch() {
  const q = query.value.trim()
  if (!q) return
  router.push({ name: 'search', query: { q } })
  closeSearch()
}
</script>

<template>
  <header class="header container" :class="{ 'header--search': searchOpen }">
    <form v-if="searchOpen" class="header-search" role="search" @submit.prevent="submitSearch">
      <AppIcon name="search" :size="22" />
      <input ref="searchInput" v-model="query" type="search" placeholder="Поиск по заголовкам" aria-label="Поиск по заголовкам" @keydown.esc="closeSearch" />
      <button type="submit">Найти</button>
      <button type="button" class="header-search__close" aria-label="Закрыть поиск" @click="closeSearch"><AppIcon name="close" /></button>
    </form>
    <template v-else>
    <nav class="nav nav--primary" aria-label="Основная навигация">
      <template v-for="link in links" :key="link.label">
        <a v-if="link.href" :href="link.href"><AppIcon :name="link.icon" :size="16" />{{ link.label }}</a>
        <RouterLink v-else :to="link.to!"><AppIcon :name="link.icon" :size="16" />{{ link.label }}</RouterLink>
      </template>
    </nav>
    <RouterLink class="brand" to="/" aria-label="Мегабайт Медиа">
      <img src="https://megabyte-media.storage.yandexcloud.net/images/general/mb-logo.svg" alt="Мегабайт Медиа" />
    </RouterLink>
    <nav class="nav nav--actions" aria-label="Социальные сети и поиск">
      <button class="circle-link" type="button" aria-label="Открыть поиск" @click="openSearch"><AppIcon name="search" :size="18" /></button>
      <a class="circle-link social social--vk" href="https://vk.com/mb.news" aria-label="Мегабайт во ВКонтакте"><SocialIcon name="vk" /></a>
      <a class="circle-link social social--youtube" href="https://www.youtube.com/channel/UCegddXXdbb8UqwLtjkjCTxA" aria-label="Мегабайт на YouTube"><SocialIcon name="youtube" /></a>
      <a class="circle-link social social--telegram" href="https://t.me/megabyte_media" aria-label="Мегабайт в Telegram"><SocialIcon name="telegram" /></a>
    </nav>
    </template>
  </header>
</template>
