<script setup lang="ts">
import BrandLogo from '@/components/atoms/BrandLogo.vue'
import SocialLinks from '@/components/molecules/SocialLinks.vue'
import FooterAsciiArt from '@/components/molecules/FooterAsciiArt.vue'
import {editorialContacts, editorialOfficial, mediaRegistration} from '@/content/editorial'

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
    <div class="footer__inner tw:page-container tw:mx-auto tw:p-6 tw:content:pl-16 tw:content:pr-16 tw:content:pt-10 tw:content:pb-10 tw:rounded-card tw:bg-footer tw:relative tw:overflow-hidden">
      <div class="footer__groups tw:z-10 tw:grid tw:gap-y-5 tw:gap-x-column tw:content:grid-cols-3 tw:relative">
        <nav class="footer__group tw:grid tw:content-start tw:justify-items-start tw:min-w-0" aria-labelledby="footer-sections">
          <h2 id="footer-sections">Разделы</h2>
          <RouterLink v-for="section in sections" :key="section.to" :to="section.to">{{ section.label }}</RouterLink>
        </nav>
        <nav class="footer__group tw:grid tw:content-start tw:justify-items-start tw:min-w-0" aria-labelledby="footer-newsroom">
          <h2 id="footer-newsroom">Редакция</h2>
          <RouterLink to="/about">О нас</RouterLink>
          <RouterLink to="/about#contacts">Контакты</RouterLink>
          <RouterLink to="/legal">Правовая информация</RouterLink>
        </nav>
        <nav class="footer__group tw:grid tw:content-start tw:justify-items-start tw:min-w-0" aria-labelledby="footer-social">
          <h2 id="footer-social">Соцсети</h2>
          <SocialLinks variant="text" tone="footer"/>
        </nav>
      </div>
      <div class="footer__details tw:relative tw:z-10 tw:grid tw:gap-y-4 tw:gap-x-column tw:content:grid-cols-3 tw:mt-6 tw:min-w-0 tw:type-meta tw:break-anywhere">
        <dl class="tw:grid tw:content-start tw:gap-1 tw:min-w-0 tw:m-0">
          <dt>Учредитель</dt>
          <dd>{{ editorialOfficial.founder }}</dd>
          <dt class="tw:mt-3">Главный редактор</dt>
          <dd>{{ editorialOfficial.editor }}</dd>
        </dl>
        <dl class="tw:grid tw:content-start tw:gap-1 tw:min-w-0 tw:m-0">
          <dt>Адрес учредителя и редакции</dt>
          <dd>{{ editorialOfficial.address }}</dd>
        </dl>
        <dl class="tw:grid tw:content-start tw:gap-1 tw:min-w-0 tw:m-0">
          <dt>Контакты</dt>
          <dd><a :href="editorialContacts.phoneHref">{{ editorialContacts.phone }}</a></dd>
          <dd><a :href="'mailto:' + editorialContacts.email">{{ editorialContacts.email }}</a></dd>
        </dl>
      </div>
      <div class="footer__bottom tw:grid tw:gap-x-column tw:gap-y-3 tw:items-end tw:mt-5">
        <div class="footer__legal tw:relative tw:z-10 tw:flex tw:items-center tw:flex-wrap tw:pt-3 tw:gap-y-1 tw:gap-x-6 tw:text-footer-caption tw:type-meta tw:min-w-0">
          <span>© Мегабайт Медиа, {{ editorialOfficial.ageRating }}</span>
          <RouterLink to="/legal#official">
            Свидетельство СМИ {{ mediaRegistration.number }} от
            <time :datetime="mediaRegistration.dateISO">{{ mediaRegistration.date }}</time>
          </RouterLink>
        </div>
        <div class="footer__brand-cell tw:relative tw:grid tw:items-end tw:justify-items-end tw:min-w-0 tw:min-h-footer-brand-region">
          <FooterAsciiArt/>
          <RouterLink class="footer__brand tw:relative tw:flex tw:items-center tw:w-full tw:max-w-footer-logo tw:min-h-tap" to="/">
            <BrandLogo class="footer__logo tw:w-full tw:h-auto" tone="light" alt="Мегабайт Медиа"/>
          </RouterLink>
        </div>
      </div>
    </div>
  </footer>
</template>

<style scoped>
@media (min-width: 768px) {
  .footer__bottom { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); }
}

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

.footer__details dt {
  color: var(--color-footer-muted);
  font: var(--type-badge);
}

.footer__details dd {
  margin: 0;
  min-inline-size: 0;
}

.footer__details a {
  display: inline-flex;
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
