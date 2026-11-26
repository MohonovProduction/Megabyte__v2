<script setup lang="ts">
const links = [
  { to: '/', label: 'Статьи' },
  { to: '/podcasts', label: 'Подкасты' },
  { to: '/newspapers', label: 'На бумаге' },
  { href: 'https://story.mbradio.ru', label: 'Истории' },
  { to: '/about', label: 'О нас' },
]
</script>

<template>
  <header class="header container">
    <RouterLink class="brand" to="/" aria-label="Мегабайт Медиа">
      <img src="https://megabyte-media.storage.yandexcloud.net/images/general/mb-logo.svg" alt="Мегабайт Медиа" />
      <span>Молодёжное медиа<br />из Петербурга</span>
    </RouterLink>
    <nav class="nav" aria-label="Основная навигация">
      <template v-for="link in links" :key="link.label">
        <a v-if="link.href" :href="link.href">{{ link.label }}</a>
        <RouterLink v-else :to="link.to!">{{ link.label }}</RouterLink>
      </template>
      <RouterLink class="circle-link" to="/search" aria-label="Поиск">⌕</RouterLink>
      <a class="circle-link social" href="https://vk.com/mb.news">VK</a>
      <a class="circle-link social" href="https://www.youtube.com/channel/UCegddXXdbb8UqwLtjkjCTxA">YT</a>
      <a class="circle-link social" href="https://t.me/megabyte_media">TG</a>
    </nav>
  </header>
</template>
