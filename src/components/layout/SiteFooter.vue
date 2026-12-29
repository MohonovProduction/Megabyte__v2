<script setup lang="ts">
import BrandLogo from '@/components/atoms/BrandLogo.vue'
import SocialLinks from '@/components/molecules/SocialLinks.vue'
import {about, mediaRegistration} from '@/content/about'

const sections = [
  {to: '/', label: 'Статьи'},
  {to: '/paper-materials/newspaper', label: 'Газета'},
  {to: '/paper-materials/newtone', label: 'Журнал NewTone'},
  {to: '/podcasts', label: 'Подкасты'},
  {to: '/stories', label: 'Большие истории'},
] as const
</script>

<template>
  <footer class="footer tw:text-on-footer tw:type-body tw:pb-6 tw:shell-compact:pb-player-clearance">
    <div class="footer__inner tw:page-container tw:mx-auto tw:p-6 tw:content:p-10 tw:rounded-card tw:bg-footer">
      <RouterLink class="footer__brand tw:flex tw:items-center tw:w-fit tw:max-w-full tw:min-h-tap tw:mb-6" to="/">
        <BrandLogo class="footer__logo tw:max-w-full tw:h-auto" tone="light" alt="Мегабайт Медиа"/>
      </RouterLink>
      <div class="footer__groups tw:grid tw:gap-y-5 tw:gap-x-column tw:content:grid-cols-3">
        <nav class="footer__group tw:grid tw:content-start tw:justify-items-start tw:min-w-0" aria-labelledby="footer-sections">
          <h2 id="footer-sections">Разделы</h2>
          <RouterLink v-for="section in sections" :key="section.to" :to="section.to">{{ section.label }}</RouterLink>
        </nav>
        <nav class="footer__group tw:grid tw:content-start tw:justify-items-start tw:min-w-0" aria-labelledby="footer-newsroom">
          <h2 id="footer-newsroom">Редакция</h2>
          <RouterLink to="/about">О нас</RouterLink>
          <RouterLink to="/about#contacts">Контакты</RouterLink>
        </nav>
        <nav class="footer__group tw:grid tw:content-start tw:justify-items-start tw:min-w-0" aria-labelledby="footer-social">
          <h2 id="footer-social">Соцсети</h2>
          <SocialLinks variant="text" tone="footer"/>
        </nav>
      </div>
      <div class="footer__legal tw:flex tw:items-center tw:flex-wrap tw:mt-5 tw:pt-3 tw:gap-y-1 tw:gap-x-6 tw:text-footer-caption tw:type-meta">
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
/* Heading typography and child links override the global article typography,
   including the text variant of SocialLinks. */
.footer__group h2 {
  width: 100%;
  margin: 0 0 var(--space-2);
  padding-block-end: var(--space-2);
  color: var(--color-footer-muted);
  font: var(--type-badge);
}

.footer__group :deep(a) {
  display: flex;
  align-items: center;
  min-block-size: var(--size-tap);
  overflow-wrap: anywhere;
}

.footer__legal a {
  display: block;
  min-block-size: auto;
  padding-block: var(--space-2);
  overflow-wrap: anywhere;
}

.footer :deep(a:is(:hover, :focus-visible)) {
  color: var(--color-footer-text);
  text-decoration: underline;
  text-underline-offset: var(--space-1);
}

.footer :deep(a:focus-visible) {
  outline: var(--focus-width) solid var(--color-footer-text);
  outline-offset: var(--space-1);
}
</style>
