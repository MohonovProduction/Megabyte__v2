<script setup lang="ts">
import BrandLogo from '@/components/atoms/BrandLogo.vue'
import SocialLinks from '@/components/molecules/SocialLinks.vue'
import { about, mediaRegistration } from '@/content/about'

const sections = [
  { to: '/', label: 'Статьи' },
  { to: '/newspapers?type=newspaper', label: 'Газета' },
  { to: '/newspapers?type=newton', label: 'Журнал NewTone' },
  { to: '/podcasts', label: 'Подкасты' },
  { to: '/stories', label: 'Большие истории' },
] as const
</script>

<template>
  <footer class="footer">
    <div class="footer__inner">
      <RouterLink class="footer__brand" to="/">
        <BrandLogo class="footer__logo" tone="light" alt="Мегабайт Медиа"/>
      </RouterLink>
      <div class="footer__groups">
        <nav class="footer__group" aria-labelledby="footer-sections">
          <h2 id="footer-sections">Разделы</h2>
          <RouterLink v-for="section in sections" :key="section.to" :to="section.to">{{ section.label }}</RouterLink>
        </nav>
        <nav class="footer__group" aria-labelledby="footer-newsroom">
          <h2 id="footer-newsroom">Редакция</h2>
          <RouterLink to="/about">О нас</RouterLink>
          <RouterLink to="/about#contacts">Контакты</RouterLink>
        </nav>
        <nav class="footer__group" aria-labelledby="footer-social">
          <h2 id="footer-social">Соцсети</h2>
          <SocialLinks variant="text" />
        </nav>
      </div>
      <div class="footer__legal">
        <span>© Мегабайт Медиа, {{ about.official.ageRating }}</span>
        <RouterLink to="/about#official">
          Свидетельство СМИ {{ mediaRegistration.number }} от
          <time :datetime="mediaRegistration.dateISO">{{ mediaRegistration.date }}</time>
        </RouterLink>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer__brand {
  display: flex;
  align-items: center;
  inline-size: fit-content;
  max-inline-size: 100%;
  min-block-size: var(--size-tap);
  margin-block-end: var(--space-6);
}

.footer__logo {
  max-inline-size: 100%;
  block-size: auto;
}
</style>
