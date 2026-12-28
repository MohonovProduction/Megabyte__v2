<script setup lang="ts">
import {useLeavingPresence} from '@/motion/presence'
import BrandLogo from '@/components/atoms/BrandLogo.vue'
import {onMounted, onUnmounted, ref, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import BaseButton from '@/components/atoms/BaseButton.vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import SearchInput from '@/components/molecules/SearchInput.vue'
import SocialLinks from '@/components/molecules/SocialLinks.vue'
import MobileMenu, {type MobileNavLink} from './MobileMenu.vue'
import {useReaderPanelsStore} from '@/stores/readerPanels'

const presence = useLeavingPresence()
const router = useRouter()
const route = useRoute()
const readerPanels = useReaderPanelsStore()
const header = ref<HTMLElement | null>(null)
const hiddenOnScroll = ref(false)
const searchOpen = ref(false)
const menuOpen = ref(false)
const query = ref('')
const searchInput = ref<InstanceType<typeof SearchInput> | null>(null)
let restoreSearchFocus = false

function afterSwap() {
  if (!searchOpen.value && restoreSearchFocus) {
    header.value?.querySelector<HTMLButtonElement>('[aria-label="Открыть поиск"]')?.focus({preventScroll: true})
    restoreSearchFocus = false
  }
}

const scrollThreshold = 12
let scrollAnchor = 0

function updateHeaderVisibility() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight
  const position = Math.max(0, Math.min(window.scrollY, maxScroll))

  // Reader-driven scrolling/layout compensation is not the user's scroll intent.
  // Keep the existing header state, but stay anchored to the new scroll position.
  if (readerPanels.navigationActive || readerPanels.fullscreen) {
    scrollAnchor = position
    return
  }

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
watch(() => readerPanels.navigationActive || readerPanels.fullscreen, () => {
  scrollAnchor = window.scrollY
}, {flush:'sync'})
watch(() => route.fullPath, () => {
  hiddenOnScroll.value = false
  scrollAnchor = window.scrollY
})

const links: MobileNavLink[] = [
  {to: '/articles', label: 'Статьи', icon: 'article'},
  {to: '/podcasts', label: 'Подкасты', icon: 'podcasts'},
  {to: '/paper-materials', label: 'На бумаге', icon: 'newspaper'},
  {to: '/stories', label: 'Большие истории', icon: 'auto_stories'},
  {to: '/about', label: 'О нас', icon: 'info'},
]

function openSearch() {
  searchOpen.value = true
}

watch(searchInput, input => input?.focus(), {flush: 'post'})

function closeSearch(restoreFocus = true) {
  restoreSearchFocus = restoreFocus
  searchOpen.value = false
  query.value = ''
}

function submitSearch() {
  const q = query.value.trim()
  if (!q) return
  router.push({name: 'articles', query: {q}})
  closeSearch(false)
}
</script>

<template>
  <header ref="header" class="header tw:sticky tw:block tw:page-container tw:mx-auto tw:px-3 tw:py-2 tw:overflow-hidden tw:layer-header tw:no-border tw:rounded-pill tw:bg-page tw:shadow-header"
          :class="{ 'header--search': searchOpen, 'header--scroll-hidden': hiddenOnScroll && !searchOpen && !menuOpen }">
    <Transition name="header-swap" mode="out-in" @after-enter="afterSwap" @before-leave="presence.leave" @before-enter="presence.enter" @after-leave="presence.done" @leave-cancelled="presence.enter">
      <form v-if="searchOpen" key="search" class="header-search tw:w-full tw:h-full tw:grid tw:items-center tw:gap-2" role="search" @submit.prevent="submitSearch">
        <SearchInput ref="searchInput" v-model="query" variant="header" label="Поиск по статьям" @keydown.esc="closeSearch()"/>
        <BaseButton variant="primary" size="sm" type="submit">Найти</BaseButton>
        <BaseButton variant="quiet" size="sm" aria-label="Закрыть поиск" @click="closeSearch()">
          <AppIcon name="close"/>
        </BaseButton>
      </form>
      <div v-else key="navigation" class="header-content tw:h-full tw:grid tw:items-center tw:gap-header-layout">
        <nav class="nav nav--primary tw:flex tw:items-center tw:gap-1" aria-label="Основная навигация">
          <template v-for="link in links" :key="link.label">
            <a v-if="link.href" :href="link.href">{{ link.label }}</a>
            <RouterLink v-else :to="link.to!">{{ link.label }}</RouterLink>
          </template>
        </nav>
        <RouterLink class="brand tw:col-start-2 tw:flex tw:items-center tw:justify-center" to="/" aria-label="Мегабайт Медиа">
          <BrandLogo alt="Мегабайт Медиа"/>
        </RouterLink>
        <nav class="nav nav--actions tw:flex tw:items-center tw:gap-1" aria-label="Социальные сети и поиск">
          <BaseButton variant="quiet" size="sm" aria-label="Открыть поиск" @click="openSearch">
            <AppIcon name="search" size="nav"/>
          </BaseButton>
          <SocialLinks/>
        </nav>
      </div>
    </Transition>
  </header>
  <MobileMenu :open="menuOpen" :links="links" @toggle="menuOpen = !menuOpen" @close="menuOpen = false"/>
</template>
