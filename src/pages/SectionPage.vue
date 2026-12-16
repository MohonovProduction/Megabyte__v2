<script setup lang="ts">
defineProps<{ section: string }>()
</script>

<template>
  <section class="section-page container">
    <p class="eyebrow">Раздел</p>
    <h1>{{ section }}</h1>
    <p>Маршрут и состояние раздела готовы. Подключение точной структуры и данных выполняется на следующем проходе
      аудита.</p>
    <RouterLink class="button" to="/">На главную</RouterLink>
  </section>
</template>
