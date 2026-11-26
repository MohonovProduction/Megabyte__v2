<script setup lang="ts">
const links = [
  { to: '/', label: 'Статьи' },
  { to: '/podcasts', label: 'Подкасты' },
  { to: '/newspapers', label: 'На бумаге' },
  { to: '/about', label: 'О нас' },
]
</script>

<template>
  <header class="header container">
    <RouterLink class="brand" to="/" aria-label="Мегабайт Медиа">
      <span class="brand__mark">MB</span>
      <span>Молодёжное медиа<br />из Петербурга</span>
    </RouterLink>
    <nav class="nav" aria-label="Основная навигация">
      <RouterLink v-for="link in links" :key="link.to" :to="link.to">{{ link.label }}</RouterLink>
      <RouterLink class="search-link" to="/search" aria-label="Поиск">⌕</RouterLink>
    </nav>
  </header>
</template>
