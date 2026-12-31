<script setup lang="ts">
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import {editorialOfficial, mediaRegistration, productionCookieNotice} from '@/content/editorial'
</script>

<template>
  <div class="reader-page legal-page tw:grid tw:content-start tw:gap-section tw:page-container tw:min-h-reader-min-height tw:mx-auto tw:pt-12 tw:pb-section">
    <div class="legal-column tw:grid tw:gap-section tw:w-full tw:max-w-reader tw:min-w-0 tw:mx-auto tw:type-reader tw:text-left tw:break-anywhere">
      <h1>Правовая информация</h1>
      <section class="editorial-section tw:grid tw:gap-content tw:min-w-0" aria-labelledby="official">
        <AnchorHeading id="official" class="tw:type-reader-heading" in-gutter>Официальная информация</AnchorHeading>
        <dl class="legal-official tw:grid tw:content-start tw:gap-3 tw:min-w-0 tw:m-0">
          <div>
            <dt>Регистрация СМИ</dt>
            <dd>{{ mediaRegistration.number }},
              <time :datetime="mediaRegistration.dateISO">{{ mediaRegistration.date }}</time>
            </dd>
          </div>
          <div>
            <dt>Главный редактор</dt>
            <dd>{{ editorialOfficial.editor }}</dd>
          </div>
          <div>
            <dt>Учредитель</dt>
            <dd>{{ editorialOfficial.founder }}</dd>
          </div>
          <div>
            <dt>Адрес учредителя и редакции</dt>
            <dd>{{ editorialOfficial.address }}</dd>
          </div>
          <div>
            <dt>Возрастное ограничение</dt>
            <dd>{{ editorialOfficial.ageRating }}</dd>
          </div>
        </dl>
      </section>

      <section class="editorial-section tw:grid tw:gap-content tw:min-w-0" aria-labelledby="cookie-policy-title">
        <AnchorHeading id="cookie-policy-title" class="tw:type-reader-heading" in-gutter>{{ productionCookieNotice.title }}</AnchorHeading>
        <p>Информация из <a class="reader-link" :href="productionCookieNotice.source">действующей версии сайта</a>.</p>
        <p v-for="paragraph in productionCookieNotice.paragraphs" :key="paragraph">{{ paragraph }}</p>
        <p>{{ productionCookieNotice.optOutBefore }} <a class="reader-link" :href="productionCookieNotice.optOutUrl">блокировщик</a>{{ productionCookieNotice.optOutAfter }}</p>
        <p>{{ productionCookieNotice.final }}</p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.legal-column :is(h1, h2, p, dd) { margin: 0; }

.legal-column h1 { font: var(--type-section); }

.legal-official dt { color: var(--text-muted); }
</style>
