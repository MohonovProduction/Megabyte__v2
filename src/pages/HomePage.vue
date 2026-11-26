<script setup lang="ts">
import FeedSection from '@/components/home/FeedSection.vue'
import HeroSection from '@/components/home/HeroSection.vue'
</script>

<template>
  <HeroSection />
  <FeedSection />
  <section class="feature-grid container">
    <RouterLink to="/podcasts" class="feature feature--dark"><span>3 новых</span><h2>Подкасты</h2><p>Разговоры о культуре, науке и людях.</p></RouterLink>
    <RouterLink to="/newspapers" class="feature feature--accent"><span>Архив</span><h2>Газета и журнал</h2><p>Свежие и архивные выпуски «Мегабайта» и NewTone.</p></RouterLink>
  </section>
</template>
