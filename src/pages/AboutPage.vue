<script setup lang="ts">
import {reactive, ref, onScopeDispose} from 'vue'
import {fetchTeam} from '@/api/articles'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import SocialLinks from '@/components/molecules/SocialLinks.vue'
import {about, mediaRegistration} from '@/content/about'

const failedPortraits = reactive(new Set<string>())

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

const sections = [
  {id: 'formats', title: 'Что мы делаем'},
  {id: 'team', title: 'Кто делает «Мегабайт»'},
  {id: 'projects', title: 'Проекты'},
  {id: 'contacts', title: 'Контакты редакции'},
  {id: 'official', title: 'Официальная информация'},
] as const
</script>

<template>
  <div class="reader-page about-page">
    <div class="about-column">
      <header class="editorial-section about-intro">
        <h1 class="about-intro__title">О нас</h1>
        <p class="about-intro__lead">{{ about.lead }}</p>
        <p class="about-prose">{{ about.work }}</p>
        <RouterLink class="editorial-button about-intro__contact" :to="{ name: 'about', hash: '#contacts' }">
          Связаться с редакцией
        </RouterLink>
      </header>

      <nav class="about-contents" aria-label="На этой странице">
        <ul>
          <li v-for="section in sections" :key="section.id">
            <RouterLink :to="{ name: 'about', hash: '#' + section.id }">{{ section.title }}</RouterLink>
          </li>
        </ul>
      </nav>

      <section class="editorial-section" aria-labelledby="formats">
        <AnchorHeading id="formats" class="about-heading" in-gutter>Что мы делаем</AnchorHeading>
        <ul class="about-grid">
          <li v-for="format in about.formats" :key="format.to" class="about-panel">
            <h3>
              <RouterLink class="about-link" :to="format.to">{{ format.title }}
                <AppIcon name="arrow_forward"/>
              </RouterLink>
            </h3>
            <p v-if="format.description">{{ format.description }}</p>
          </li>
        </ul>
      </section>

      <section v-if="about.team" class="editorial-section" aria-labelledby="team">
        <AnchorHeading id="team" class="about-heading" in-gutter>Кто делает «Мегабайт»</AnchorHeading>
        <p class="about-prose">{{ about.team }}</p>
        <ContentStatus :loading="loading" :error="error" :empty="!groups.length" @load="loadTeam"/>
        <div class="about-grid">
          <section v-for="group in groups" :key="group.role" class="about-panel motion-reveal">
            <h3>{{ group.role }}</h3>
            <ul class="about-team">
              <li v-for="person in group.people" :key="person.id">
                <RouterLink class="about-team__lead" :to="{ name: 'author', params: { id: person.id } }">
                  <span class="about-team__portrait" aria-hidden="true">
                    <DecodedImage v-if="person.avatar && !failedPortraits.has(person.name)" :src="person.avatar"
                                  alt="" loading="lazy" @error="failedPortraits.add(person.name)"/>
                    <AppIcon v-else name="person"/>
                  </span>
                  <span class="about-team__name">{{ person.name }}</span>
                </RouterLink>
              </li>
            </ul>
          </section>
        </div>
      </section>

      <section v-if="about.projects.length" class="editorial-section" aria-labelledby="projects">
        <AnchorHeading id="projects" class="about-heading" in-gutter>Проекты</AnchorHeading>
        <ul class="about-grid">
          <li v-for="project in about.projects" :key="project.title" class="about-panel">
            <h3>{{ project.title }}</h3>
            <p>{{ project.description }}</p>
            <a v-if="project.href" class="about-link" :href="project.href" :aria-label="'Подробнее: ' + project.title">
              Подробнее
              <AppIcon name="arrow_outward"/>
            </a>
          </li>
        </ul>
      </section>

      <section class="editorial-section" aria-labelledby="contacts">
        <AnchorHeading id="contacts" class="about-heading" in-gutter>Контакты редакции</AnchorHeading>
        <address class="about-panel about-contact">
          <dl>
            <dt>Почта</dt>
            <dd><a :href="'mailto:' + about.contacts.email">{{ about.contacts.email }}</a></dd>
            <dt>Телефон</dt>
            <dd><a :href="about.contacts.phoneHref">{{ about.contacts.phone }}</a></dd>
            <dt>Адрес</dt>
            <dd>{{ about.contacts.address }}</dd>
          </dl>
          <nav class="about-social" aria-label="Социальные сети редакции">
            <SocialLinks variant="text"/>
          </nav>
        </address>
      </section>

      <section class="editorial-section" aria-labelledby="official">
        <AnchorHeading id="official" class="about-heading" in-gutter>Официальная информация</AnchorHeading>
        <dl class="about-panel about-official">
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
      </section>
    </div>
  </div>
</template>

<style scoped>
.about-column {
  display: grid;
  gap: var(--section-gap);
  width: min(100%, var(--reader-measure));
  min-width: 0;
  margin-inline: auto;
  font: var(--type-reader);
  text-align: left;
  overflow-wrap: anywhere;
}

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

.about-intro__contact {
  justify-self: start;
}

.about-contents ul {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--column-gap);
  list-style: none;
  margin: 0;
  padding: 0;
  font: var(--type-compact);
}

.about-contents a {
  display: inline-flex;
  min-block-size: var(--size-tap);
  align-items: center;
}

.about-grid {
  display: grid;
  grid-template-columns: repeat(var(--about-columns, 1), minmax(0, 1fr));
  gap: var(--space-6) var(--column-gap);
  list-style: none;
  padding: 0;
  margin: 0;
}

.about-panel,
.about-team {
  display: grid;
  align-content: start;
  gap: var(--space-3);
  min-width: 0;
}

.about-panel h3 {
  font: var(--type-card);
}

.about-panel p,
.about-contact dt,
.about-official dt,
.about-team__role {
  color: var(--color-muted);
}

.about-team {
  list-style: none;
  padding: 0;
  margin: 0;
}

.about-team__lead {
  display: grid;
  grid-template-columns: var(--space-12) minmax(0, 1fr);
  gap: var(--space-3);
  align-items: center;
}

.about-team__name {
  font-weight: 600;
  transition: color var(--motion-feedback) var(--motion-easing);
}

.about-team__lead:hover {
  color: var(--color-accent);
}

.about-team__portrait {
  display: grid;
  place-items: center;
  aspect-ratio: var(--cover-square);
  border-radius: var(--radius-pill);
  overflow: hidden;
  color: var(--color-muted);
  background: var(--color-cover-placeholder);
}

.about-team__portrait img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.about-link {
  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
  justify-self: start;
  min-block-size: var(--size-tap);
  font-weight: 600;
}

.about-contents a:is(:hover, :focus-visible),
.about-link:is(:hover, :focus-visible),
.about-contact a:is(:hover, :focus-visible) {
  color: var(--color-accent);
}

.about-contact {
  font-style: normal;
}

.about-contact dl {
  display: grid;
  grid-template-columns: minmax(0, max-content) minmax(0, 1fr);
  gap: var(--space-2) var(--column-gap);
}

.about-social {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--column-gap);
}

.about-social a {
  display: inline-flex;
  min-block-size: var(--size-tap);
  align-items: center;
}

@media (min-width: 768px) {
  .about-grid {
    --about-columns: 2;
  }
}
</style>
