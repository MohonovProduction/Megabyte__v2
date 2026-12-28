<script setup lang="ts">
import {useRoute} from 'vue-router'
import {updateMetadata} from '@/utils/pageMetadata'
import AuthorProfile from '@/components/author/AuthorProfile.vue'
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
      <AuthorProfile :author="author"/>
      <AuthorPublications :key="id" :id="id"/>
    </template>
    <PageStatus v-else-if="status === 'missing'" title="Профиль не найден" variant="reader" embedded/>
    <AuthorProfile v-else-if="status === 'loading'"/>
    <ContentStatus v-else :loading="false" :error="status === 'error'" :empty="false" @load="load"/>
  </div>
</template>
