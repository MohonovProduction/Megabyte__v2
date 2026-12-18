<script setup lang="ts">
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import SocialLinks from '@/components/molecules/SocialLinks.vue'
import { about, mediaRegistration } from '@/content/about'
</script>

<template>
  <div class="editorial-home about-page">
    <header class="editorial-section about-intro">
      <h1 class="about-intro__title">О нас</h1>
      <p class="about-intro__lead">{{ about.lead }}</p>
      <p class="about-prose">{{ about.work }}</p>
      <RouterLink class="editorial-button about-intro__contact" :to="{ name: 'about', hash: '#contacts' }">
        Связаться с редакцией
      </RouterLink>
    </header>

    <section class="editorial-section" aria-labelledby="formats">
      <AnchorHeading id="formats" class="about-heading">Что мы делаем</AnchorHeading>
      <ul class="about-grid">
        <li v-for="format in about.formats" :key="format.to" class="about-panel">
          <h3><RouterLink class="about-link" :to="format.to">{{ format.title }}<AppIcon name="arrow_forward"/></RouterLink></h3>
          <p v-if="format.description">{{ format.description }}</p>
        </li>
      </ul>
    </section>

    <section v-if="about.team" class="editorial-section" aria-labelledby="team">
      <AnchorHeading id="team" class="about-heading">Кто делает «Мегабайт»</AnchorHeading>
      <p class="about-prose">{{ about.team }}</p>
      <dl class="about-team">
        <div v-for="lead in about.teamLeads" :key="lead.name">
          <dt>{{ lead.name }}</dt>
          <dd>{{ lead.role }}</dd>
        </div>
      </dl>
      <a class="about-link" :href="about.teamSource">Редакция на сайте ИТМО<AppIcon name="arrow_outward"/></a>
    </section>

    <section v-if="about.projects.length" class="editorial-section" aria-labelledby="projects">
      <AnchorHeading id="projects" class="about-heading">Проекты</AnchorHeading>
      <ul class="about-grid">
        <li v-for="project in about.projects" :key="project.title" class="about-panel">
          <h3>{{ project.title }}</h3>
          <p>{{ project.description }}</p>
          <a v-if="project.href" class="about-link" :href="project.href" :aria-label="'Подробнее: ' + project.title">
            Подробнее<AppIcon name="arrow_outward"/>
          </a>
        </li>
      </ul>
    </section>

    <section class="editorial-section" aria-labelledby="contacts">
      <AnchorHeading id="contacts" class="about-heading">Контакты редакции</AnchorHeading>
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
          <SocialLinks variant="footer"/>
        </nav>
      </address>
    </section>

    <section class="editorial-section" aria-labelledby="official">
      <AnchorHeading id="official" class="about-heading">Официальная информация</AnchorHeading>
      <dl class="about-panel about-official">
        <div>
          <dt>Регистрация СМИ</dt>
          <dd>{{ mediaRegistration.number }}, <time :datetime="mediaRegistration.dateISO">{{ mediaRegistration.date }}</time></dd>
        </div>
        <div><dt>Главный редактор</dt><dd>{{ about.official.editor }}</dd></div>
        <div><dt>Учредитель</dt><dd>{{ about.official.founder }}</dd></div>
        <div><dt>Адрес учредителя и редакции</dt><dd>{{ about.official.address }}</dd></div>
        <div><dt>Возрастное ограничение</dt><dd>{{ about.official.ageRating }}</dd></div>
      </dl>
    </section>
  </div>
</template>

<style scoped>
.about-intro__title,
.about-intro__lead,
.about-heading,
.about-prose,
.about-panel :is(h3, p, dl, dd) {
  margin: 0;
  overflow-wrap: anywhere;
}

.about-intro__title { font: var(--type-display); }
.about-intro__lead { font: var(--type-reader-heading); max-inline-size: var(--reader-measure); }
.about-intro__contact { justify-self: start; }
.about-heading { font: var(--type-reader-heading); }
.about-prose { max-inline-size: var(--reader-measure); font: var(--type-body); }

.about-grid {
  display: grid;
  grid-template-columns: repeat(var(--about-columns, 1), minmax(0, 1fr));
  gap: var(--column-gap);
  list-style: none;
  padding: 0;
  margin: 0;
}

.about-panel {
  display: grid;
  align-content: start;
  gap: var(--space-3);
  padding: var(--space-5);
  background: var(--color-surface);
  border-radius: var(--radius-card);
  color: var(--color-ink);
  font: var(--type-body);
}

.about-panel h3 { font: var(--type-card); }
.about-panel p { color: var(--color-muted); }
.about-link {
  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
  justify-self: start;
  min-block-size: var(--size-tap);
  font-weight: 600;
}

.about-link:is(:hover, :focus-visible),
.about-contact a:is(:hover, :focus-visible) {
  color: var(--color-accent);
}

.about-contact { justify-self: start; }
.about-contact dl {
  display: grid;
  grid-template-columns: minmax(0, max-content) minmax(0, 1fr);
  gap: var(--space-3) var(--space-5);
}
.about-contact dt { color: var(--color-muted); }
.about-contact a { overflow-wrap: anywhere; }
.about-social { display: flex; flex-wrap: wrap; gap: var(--space-2); }

@media (min-width: 768px) {
  .about-grid { --about-columns: 2; }
}
</style>
