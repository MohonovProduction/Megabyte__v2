<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import AppIcon from '@/components/atoms/AppIcon.vue'
import SocialLinks from '@/components/molecules/SocialLinks.vue'
import MobileMenu, {type MobileNavLink} from './MobileMenu.vue'

const router = useRouter()
const route = useRoute()
const header = ref<HTMLElement | null>(null)
const hiddenOnScroll = ref(false)
const searchOpen = ref(false)
const menuOpen = ref(false)
const query = ref('')
const searchInput = ref<HTMLInputElement | null>(null)
const scrollThreshold = 12
let scrollAnchor = 0

function updateHeaderVisibility() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight
  const position = Math.max(0, Math.min(window.scrollY, maxScroll))

  if (position <= (header.value?.offsetHeight ?? 0) || searchOpen.value || menuOpen.value || header.value?.querySelector(':focus-visible')) {
    hiddenOnScroll.value = false
    scrollAnchor = position
    return
  }

  if (hiddenOnScroll.value && position > scrollAnchor) scrollAnchor = position
  if (!hiddenOnScroll.value && position < scrollAnchor) scrollAnchor = position
  if (Math.abs(position - scrollAnchor) < scrollThreshold) return

  hiddenOnScroll.value = position > scrollAnchor
  scrollAnchor = position
}

onMounted(() => {
  scrollAnchor = window.scrollY
  window.addEventListener('scroll', updateHeaderVisibility, {passive: true})
})
onUnmounted(() => window.removeEventListener('scroll', updateHeaderVisibility))
watch(() => route.fullPath, () => {
  hiddenOnScroll.value = false
  scrollAnchor = window.scrollY
})

const links: MobileNavLink[] = [
  {to: '/', label: 'Статьи', icon: 'article'},
  {to: '/podcasts', label: 'Подкасты', icon: 'podcasts'},
  {to: '/newspapers', label: 'На бумаге', icon: 'newspaper'},
  {to: '/stories', label: 'Истории', icon: 'auto_stories'},
  {to: '/about', label: 'О нас', icon: 'info'},
]

function openSearch() {
  searchOpen.value = true
}

watch(searchInput, input => input?.focus({ preventScroll: true }), { flush: 'post' })

function closeSearch() {
  searchOpen.value = false
  query.value = ''
}

function submitSearch() {
  const q = query.value.trim()
  if (!q) return
  router.push({name: 'search', query: {q}})
  closeSearch()
}
</script>

<template>
  <header ref="header" class="header container"
    :class="{ 'header--search': searchOpen, 'header--scroll-hidden': hiddenOnScroll && !searchOpen && !menuOpen }">
    <Transition name="header-swap" mode="out-in">
      <form v-if="searchOpen" key="search" class="header-search" role="search" @submit.prevent="submitSearch">
        <AppIcon name="search" :size="22"/>
        <input ref="searchInput" v-model="query" type="search" placeholder="Поиск по заголовкам" aria-label="Поиск по заголовкам" @keydown.esc="closeSearch"/>
        <button type="submit">Найти</button>
        <button type="button" class="header-search__close" aria-label="Закрыть поиск" @click="closeSearch">
          <AppIcon name="close"/>
        </button>
      </form>
      <div v-else key="navigation" class="header-content">
        <nav class="nav nav--primary" aria-label="Основная навигация">
          <template v-for="link in links" :key="link.label">
            <a v-if="link.href" :href="link.href">
              <AppIcon :name="link.icon" :size="16"/>
              {{ link.label }}</a>
            <RouterLink v-else :to="link.to!">
              <AppIcon :name="link.icon" :size="16"/>
              {{ link.label }}
            </RouterLink>
          </template>
        </nav>
        <RouterLink class="brand" to="/" aria-label="Мегабайт Медиа">
          <img src="https://megabyte-media.storage.yandexcloud.net/images/general/mb-logo.svg" alt="Мегабайт Медиа"/>
        </RouterLink>
        <nav class="nav nav--actions" aria-label="Социальные сети и поиск">
          <button class="circle-link" type="button" aria-label="Открыть поиск" @click="openSearch">
            <AppIcon name="search" :size="18"/>
          </button>
          <SocialLinks/>
        </nav>
      </div>
    </Transition>
  </header>
  <MobileMenu :open="menuOpen" :links="links" @toggle="menuOpen = !menuOpen" @close="menuOpen = false"/>
</template>
