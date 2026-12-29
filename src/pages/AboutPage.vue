<script setup lang="ts">
import BaseButton from '@/components/atoms/BaseButton.vue'
import AvatarImage from '@/components/atoms/AvatarImage.vue'
import {ref, onScopeDispose} from 'vue'
import {fetchTeam} from '@/api/articles'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import SocialLinks from '@/components/molecules/SocialLinks.vue'
import {about, mediaRegistration, productionCookieNotice} from '@/content/about'

const groups = ref<Awaited<ReturnType<typeof fetchTeam>>>([])
const loading = ref(false)
const error = ref(false)
const controller = new AbortController()

async function loadTeam() {
  loading.value = true
  error.value = false
  try {
    groups.value = await fetchTeam(controller.signal)
  } catch {
    error.value = true
  } finally {
    loading.value = false
  }
}

void loadTeam()
onScopeDispose(() => controller.abort())

</script>

<template>
  <div class="reader-page tw:grid tw:content-start tw:gap-section tw:page-container tw:min-h-reader-min-height tw:mx-auto tw:pt-12 tw:pb-section about-page">
    <div class="about-column tw:grid tw:gap-section tw:w-full tw:max-w-reader tw:min-w-0 tw:mx-auto tw:type-reader tw:text-left tw:break-anywhere">
      <header class="editorial-section about-intro tw:grid tw:gap-content tw:min-w-0">
        <h1 class="about-intro__title">О нас</h1>
        <p class="about-intro__lead">{{ about.lead }}</p>
        <p class="about-prose">{{ about.work }}</p>
        <BaseButton class="about-intro__contact tw:justify-self-start" :to="{ name: 'about', hash: '#contacts' }">
          Связаться с редакцией
        </BaseButton>
      </header>

      <section class="editorial-section tw:grid tw:gap-content tw:min-w-0" aria-labelledby="formats">
        <AnchorHeading id="formats" class="about-heading" in-gutter>Что мы делаем</AnchorHeading>
        <ul class="about-grid tw:grid tw:grid-cols-1 tw:content:grid-cols-2 tw:gap-y-6 tw:gap-x-column tw:list-none tw:p-0 tw:m-0">
          <li v-for="format in about.formats" :key="format.to" class="about-panel tw:grid tw:content-start tw:gap-3 tw:min-w-0">
            <h3>
              <RouterLink class="about-link tw:inline-flex tw:gap-2 tw:items-center tw:justify-self-start tw:min-h-tap tw:font-emphasis" :to="format.to">{{ format.title }}
                <AppIcon name="arrow_forward"/>
              </RouterLink>
            </h3>
            <p v-if="format.description">{{ format.description }}</p>
          </li>
        </ul>
      </section>

      <section v-if="about.team" class="editorial-section tw:grid tw:gap-content tw:min-w-0" aria-labelledby="team">
        <AnchorHeading id="team" class="about-heading" in-gutter>Кто делает «Мегабайт»</AnchorHeading>
        <p class="about-prose">{{ about.team }}</p>
        <ContentStatus :loading="loading" :error="error" :empty="!groups.length" @load="loadTeam"/>
        <div class="about-grid tw:grid tw:grid-cols-1 tw:gap-y-6 tw:min-w-0">
          <section v-for="group in groups" :key="group.role" :aria-label="group.role" class="about-panel motion-reveal tw:grid tw:content-start tw:gap-3 tw:min-w-0">
            <h3>{{ group.role }}</h3>
            <ul class="about-team tw:grid tw:grid-cols-1 tw:content:grid-cols-2 tw:wide:grid-cols-3 tw:content-start tw:gap-y-3 tw:gap-x-column tw:min-w-0 tw:list-none tw:p-0 tw:m-0">
              <li v-for="person in group.people" :key="person.id" class="tw:min-w-0">
                <RouterLink class="about-team__lead tw:grid tw:gap-3 tw:items-center tw:min-w-0" :to="{ name: 'author', params: { id: person.id } }">
                  <AvatarImage :src="person.avatar" size="portrait" class="about-team__portrait tw:self-center"/>
                  <span class="about-team__name tw:font-emphasis tw:min-w-0">{{ person.name }}</span>
                </RouterLink>
              </li>
            </ul>
          </section>
        </div>
      </section>

      <section v-if="about.projects.length" class="editorial-section tw:grid tw:gap-content tw:min-w-0" aria-labelledby="projects">
        <AnchorHeading id="projects" class="about-heading" in-gutter>Проекты</AnchorHeading>
        <ul class="about-grid tw:grid tw:grid-cols-1 tw:content:grid-cols-2 tw:gap-y-6 tw:gap-x-column tw:list-none tw:p-0 tw:m-0">
          <li v-for="project in about.projects" :key="project.title" class="about-panel tw:grid tw:content-start tw:gap-3 tw:min-w-0">
            <h3>{{ project.title }}</h3>
            <p>{{ project.description }}</p>
            <a v-if="project.href" class="about-link tw:inline-flex tw:gap-2 tw:items-center tw:justify-self-start tw:min-h-tap tw:font-emphasis" :href="project.href" :aria-label="'Подробнее: ' + project.title">
              Подробнее
              <AppIcon name="arrow_outward"/>
            </a>
          </li>
        </ul>
      </section>

      <section class="editorial-section tw:grid tw:gap-content tw:min-w-0" aria-labelledby="contacts">
        <AnchorHeading id="contacts" class="about-heading" in-gutter>Контакты редакции</AnchorHeading>
        <address class="about-panel about-contact tw:grid tw:content-start tw:gap-3 tw:min-w-0 tw:not-italic">
          <dl>
            <dt>Почта</dt>
            <dd><a :href="'mailto:' + about.contacts.email">{{ about.contacts.email }}</a></dd>
            <dt>Телефон</dt>
            <dd><a :href="about.contacts.phoneHref">{{ about.contacts.phone }}</a></dd>
            <dt>Адрес</dt>
            <dd>{{ about.contacts.address }}</dd>
          </dl>
          <nav class="about-social tw:flex tw:flex-wrap tw:gap-y-2 tw:gap-x-column" aria-label="Социальные сети редакции">
            <SocialLinks variant="text"/>
          </nav>
        </address>
      </section>

      <section class="editorial-section tw:grid tw:gap-content tw:min-w-0" aria-labelledby="official">
        <AnchorHeading id="official" class="about-heading" in-gutter>Официальная информация</AnchorHeading>
        <dl class="about-panel about-official tw:grid tw:content-start tw:gap-3 tw:min-w-0">
          <div>
            <dt>Регистрация СМИ</dt>
            <dd>{{ mediaRegistration.number }},
              <time :datetime="mediaRegistration.dateISO">{{ mediaRegistration.date }}</time>
            </dd>
          </div>
          <div>
            <dt>Главный редактор</dt>
            <dd>{{ about.official.editor }}</dd>
          </div>
          <div>
            <dt>Учредитель</dt>
            <dd>{{ about.official.founder }}</dd>
          </div>
          <div>
            <dt>Адрес учредителя и редакции</dt>
            <dd>{{ about.official.address }}</dd>
          </div>
          <div>
            <dt>Возрастное ограничение</dt>
            <dd>{{ about.official.ageRating }}</dd>
          </div>
        </dl>
        <section class="tw:grid tw:gap-3 tw:min-w-0" aria-labelledby="cookie-policy-title">
          <h3 id="cookie-policy-title">{{ productionCookieNotice.title }}</h3>
          <p>Информация из <a class="reader-link" :href="productionCookieNotice.source">действующей версии сайта</a>.</p>
          <p v-for="paragraph in productionCookieNotice.paragraphs" :key="paragraph">{{ paragraph }}</p>
          <p>{{ productionCookieNotice.optOutBefore }} <a class="reader-link" :href="productionCookieNotice.optOutUrl">блокировщик</a>{{ productionCookieNotice.optOutAfter }}</p>
          <p>{{ productionCookieNotice.final }}</p>
        </section>
      </section>
    </div>
  </div>
</template>

<style scoped>
.about-column :is(h1, h2, h3, p, dl, dd) {
  margin: 0;
}

.about-intro__title {
  font: var(--type-display);
}

.about-intro__lead,
.about-heading {
  font: var(--type-reader-heading);
}

.about-panel h3 {
  font: var(--type-card);
}

.about-panel p,
.about-contact dt,
.about-official dt {
  color: var(--text-muted);
}

.about-team__lead {
  grid-template-columns: var(--space-12) minmax(0, 1fr);
}

.about-team__lead, .about-link, .about-contact a {
  transition: color var(--motion-ink) var(--motion-easing);
}

.about-team__lead:is(:hover, :focus-visible) {
  color: var(--text-accent);
}

.about-link:is(:hover, :focus-visible),
.about-contact a:is(:hover, :focus-visible) {
  color: var(--text-accent);
}

.about-contact dl {
  display: grid;
  grid-template-columns: minmax(0, max-content) minmax(0, 1fr);
  gap: var(--space-2) var(--column-gap);
}

.about-social a {
  display: inline-flex;
  min-block-size: var(--size-tap);
  align-items: center;
}

</style>
