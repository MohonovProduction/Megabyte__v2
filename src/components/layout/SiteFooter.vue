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
    <div class="footer__inner tw:page-container tw:mx-auto tw:grid tw:gap-6 tw:p-6 tw:content:pl-16 tw:content:pr-16 tw:content:pt-10 tw:content:pb-10 tw:rounded-card tw:bg-footer tw:relative tw:overflow-hidden">
      <div class="footer__groups tw:z-10 tw:grid tw:gap-y-6 tw:gap-x-column tw:content:grid-cols-2 tw:wide:grid-cols-4 tw:relative">
        <div class="footer__details tw:grid tw:gap-6 tw:content-start tw:min-w-0">
          <dl class="footer__group tw:grid tw:gap-2 tw:content-start tw:m-0 tw:min-w-0">
            <dt>Учредитель</dt>
            <dd>{{ editorialOfficial.founder }}</dd>
          </dl>
          <dl class="footer__group tw:grid tw:gap-2 tw:content-start tw:m-0 tw:min-w-0">
            <dt>Главный редактор</dt>
            <dd>{{ editorialOfficial.editor }}</dd>
          </dl>
          <dl class="footer__group tw:grid tw:gap-2 tw:content-start tw:m-0 tw:min-w-0">
            <dt>Контакты</dt>
            <dd class="tw:grid tw:justify-items-start">
              <a :href="editorialContacts.phoneHref">{{ editorialContacts.phone }}</a>
              <a :href="'mailto:' + editorialContacts.email">{{ editorialContacts.email }}</a>
            </dd>
          </dl>
        </div>
        <nav class="footer__group tw:grid tw:gap-2 tw:content-start tw:min-w-0" aria-labelledby="footer-sections">
          <h2 id="footer-sections">Разделы</h2>
          <div class="tw:grid tw:justify-items-start">
            <RouterLink v-for="section in sections" :key="section.to" :to="section.to">{{ section.label }}</RouterLink>
          </div>
        </nav>
        <nav class="footer__group tw:grid tw:gap-2 tw:content-start tw:min-w-0" aria-labelledby="footer-newsroom">
          <h2 id="footer-newsroom">Редакция</h2>
          <div class="tw:grid tw:justify-items-start">
            <RouterLink to="/about">О нас</RouterLink>
            <RouterLink to="/about#contacts">Контакты</RouterLink>
            <RouterLink to="/legal">Правовая информация</RouterLink>
          </div>
        </nav>
        <nav class="footer__group tw:grid tw:gap-2 tw:content-start tw:min-w-0" aria-labelledby="footer-social">
          <h2 id="footer-social">Соцсети</h2>
          <div class="tw:grid tw:justify-items-start">
            <SocialLinks variant="text" tone="footer"/>
          </div>
        </nav>
      </div>
      <div class="footer__bottom tw:grid tw:gap-x-column tw:gap-y-6 tw:items-start">
        <div class="tw:relative tw:z-10 tw:grid tw:gap-6 tw:min-w-0">
          <dl class="footer__address footer__group tw:grid tw:gap-2 tw:content-start tw:m-0 tw:min-w-0">
            <dt>Адрес учредителя и редакции</dt>
            <dd>{{ editorialOfficial.address }}</dd>
          </dl>
          <div class="footer__legal tw:flex tw:items-start tw:flex-wrap tw:gap-y-2 tw:gap-x-6 tw:text-footer-caption tw:type-meta tw:min-w-0">
            <span>© Мегабайт Медиа, {{ editorialOfficial.ageRating }}</span>
            <RouterLink to="/legal#official">
              Свидетельство СМИ {{ mediaRegistration.number }} от
              <time :datetime="mediaRegistration.dateISO">{{ mediaRegistration.date }}</time>
            </RouterLink>
          </div>
        </div>
        <div class="footer__brand-cell tw:relative tw:self-end tw:grid tw:items-end tw:justify-items-end tw:min-w-0 tw:min-h-footer-brand-region">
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

/* One label-to-content rhythm for all groups. Links keep the same tap
   target across navigation, social and contact lists. Top alignment removes
   the hidden extra offset that centered a short link inside that target. */
.footer__group :is(h2, dt) {
  margin: 0;
  color: var(--color-footer-muted);
  font: var(--type-badge);
}

.footer__group :is(dd, a) {
  min-inline-size: 0;
  overflow-wrap: anywhere;
}

.footer__group dd {
  margin: 0;
}

.footer__group :deep(a) {
  display: flex;
  align-items: flex-start;
  min-block-size: var(--size-tap);
  max-inline-size: 100%;
  overflow-wrap: anywhere;
}

/* Legal text retains the secondary typography without a smaller tap area. */
.footer__legal a {
  display: block;
  min-block-size: var(--size-tap);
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
