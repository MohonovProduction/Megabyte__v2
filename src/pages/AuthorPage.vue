<script setup lang="ts">
import {useRoute} from 'vue-router'
import {updateMetadata} from '@/utils/pageMetadata'
import AvatarImage from '@/components/atoms/AvatarImage.vue'
import {toRef, watch} from 'vue'
import {fetchAuthor} from '@/api/articles'
import AuthorPublications from '@/components/author/AuthorPublications.vue'
import PageStatus from '@/components/molecules/PageStatus.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import {useRouteResource} from '@/composables/useRouteResource'

const props = defineProps<{ id: string }>()
const {data: author, status, load} = useRouteResource(toRef(props, 'id'), fetchAuthor)
const route = useRoute()
const pagePath = route.path
watch(author, value => {
  if (value && route.path === pagePath) updateMetadata(pagePath, {
    title: value.name,
    description: value.description,
    cover: value.avatar
  })
}, {immediate: true})
</script>

<template>
  <div class="editorial-home editorial-home--front author-page tw:grid tw:grid-cols-1 tw:page-container tw:mx-auto tw:pt-8 tw:pb-section tw:gap-section" :aria-busy="status === 'loading'">
    <template v-if="author">
      <header class="reader-heading author-heading tw:grid tw:grid-cols-1 tw:gap-column tw:items-start tw:content:grid-cols-catalog">
        <AvatarImage :src="author.avatar" size="profile" class="author-heading__avatar tw:content:justify-self-center"/>
        <div>
          <h1>{{ author.name }}</h1>
          <p v-if="author.role" class="editorial-meta">{{ author.role }}</p>
          <p v-if="author.description" class="author-heading__bio">{{ author.description }}</p>
          <ul v-if="author.socials.length" class="author-heading__socials">
            <li v-for="social in author.socials" :key="social.href">
              <a class="reader-link" :href="social.href">{{ social.label }}</a>
            </li>
          </ul>
        </div>
      </header>
      <AuthorPublications :key="id" :id="id"/>
    </template>
    <PageStatus v-else-if="status === 'missing'" title="Профиль не найден" variant="reader" embedded/>
    <header v-else-if="status === 'loading'" class="reader-heading author-heading tw:grid tw:grid-cols-1 tw:gap-column tw:items-start tw:content:grid-cols-catalog" aria-hidden="true">
      <span class="author-heading__avatar editorial-shimmer tw:w-author-avatar tw:aspect-cover-square tw:rounded-card tw:content:justify-self-center"/>
      <div class="editorial-skeleton__copy">
        <span class="editorial-skeleton__line"/>
        <span class="editorial-skeleton__line editorial-skeleton__line--short"/>
      </div>
    </header>
    <ContentStatus v-else :loading="false" :error="status === 'error'" :empty="false" @load="load"/>
  </div>
</template>

<style scoped>
/* Widen the specialized author header beyond the shared reader-heading measure. */
.author-heading { width: 100%; }
@media (min-width: 768px) {
  .author-heading > div { grid-column: span 2; }
}
</style>
