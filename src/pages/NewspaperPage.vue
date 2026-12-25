<script setup lang="ts">
import {useRoute} from 'vue-router'
import {updateMetadata} from '@/utils/pageMetadata'
import {computed, ref, watch, toRef, defineAsyncComponent} from 'vue'
import {useRouteResource} from '@/composables/useRouteResource'
import {fetchIssue} from '@/api/content'
import {formatEditorialDate} from '@/utils/editorialContent'
import PageStatus from '@/components/molecules/PageStatus.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import PdfDownloadButton from '@/components/molecules/PdfDownloadButton.vue'

const PdfReader = defineAsyncComponent(() => import('@/components/molecules/PdfReader.vue'))
const readerMounted = ref(false)
const props = defineProps<{ id: string }>()
const {data, status, load} = useRouteResource(toRef(props, 'id'), fetchIssue)
const route = useRoute()
const pagePath = route.path
watch(data, value => {
  if (value && route.path === pagePath) updateMetadata(pagePath, value)
}, {immediate: true})
const coverRatio = ref<number>()
const previewRatio = computed(() => coverRatio.value
    ?? (data.value?.type === 'newton' ? 'var(--paper-cover-frame)' : 'var(--paper-ratio)'))

function readCover(event: Event) {
  const img = event.currentTarget as HTMLImageElement
  if (img.naturalWidth && img.naturalHeight) coverRatio.value = img.naturalWidth / img.naturalHeight
}

watch(() => props.id, () => {
  readerMounted.value = false
  coverRatio.value = undefined
})
</script>
<template>
  <div class="reader-page" :aria-busy="status === 'loading'">
    <RouterLink class="reader-link" :to="{ name: 'newspapers', query: { type: data?.type } }">К архиву</RouterLink>
    <template v-if="data">
      <header class="reader-heading"><h1>{{ data.title }}</h1>
        <time v-if="data.date" :datetime="data.date">{{ formatEditorialDate(data.date) }}</time>
      </header>
      <div class="issue" :style="{ '--issue-preview-ratio': previewRatio }">
        <PdfDownloadButton v-if="data.pdf" :key="'download-' + id" :url="data.pdf" :issue-id="id"/>
        <div v-if="!readerMounted && (data.cover || data.pdf)" class="pdf-sheet pdf-sheet--preview" :class="{ 'editorial-shimmer': !data.cover }">
          <img v-if="data.cover" :src="data.cover" :alt="data.title" fetchpriority="high" @load="readCover"/>
        </div>
        <PdfReader @vue:mounted="readerMounted = true" @cover-load="readCover" v-if="data.pdf" :key="id" :url="data.pdf" :cover="data.cover"/>
        <p v-else role="alert">Файл выпуска недоступен.</p>
      </div>
    </template>
    <template v-else-if="status === 'loading'">
      <div class="reader-heading editorial-skeleton__copy" aria-hidden="true">
        <span class="editorial-skeleton__line"/>
        <span class="editorial-skeleton__line editorial-skeleton__line--short"/>
      </div>
      <div class="issue" aria-hidden="true">
        <span class="editorial-skeleton__line editorial-skeleton__line--short issue__download-placeholder"/>
        <div class="pdf-sheet pdf-sheet--preview editorial-shimmer"/>
      </div>
    </template>
    <PageStatus v-else-if="status === 'missing'" title="Выпуск не найден" variant="reader" embedded back-to="/newspapers" back-label="К архиву"/>
    <ContentStatus v-else :loading="false" error :empty="false" @load="load"/>
  </div>
</template>
