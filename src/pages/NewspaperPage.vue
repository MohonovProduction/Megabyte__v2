<script setup lang="ts">
import {useRoute, useRouter} from 'vue-router'
import {updateMetadata} from '@/utils/pageMetadata'
import {computed, ref, watch, toRef, defineAsyncComponent} from 'vue'
import {useRouteResource} from '@/composables/useRouteResource'
import {fetchIssue} from '@/api/content'
import {formatEditorialDate} from '@/utils/editorialContent'
import PageStatus from '@/components/molecules/PageStatus.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import PdfDownloadButton from '@/components/molecules/PdfDownloadButton.vue'
import BaseButton from '@/components/atoms/BaseButton.vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import {paperCover} from '@/utils/responsiveImage'
import {paperCatalogPath, paperIssuePath, paperType} from '@/utils/paperRoutes'

const PdfReader = defineAsyncComponent(() => import('@/components/molecules/PdfReader.vue'))
const readerMounted = ref(false)
const props = defineProps<{ id: string }>()
const {data, status, load} = useRouteResource(toRef(props, 'id'), fetchIssue)
const route = useRoute()
const router = useRouter()
const archivePath = computed(() => paperCatalogPath(paperType(data.value?.type) ?? paperType(route.meta.paperType)))
watch([data, () => route.path], ([value]) => {
  if (!value || !route.meta.paperIssue || String(route.params.id) !== props.id) return
  const type = paperType(value.type)
  if (type && (route.name === 'legacy-paper-issue' || route.meta.paperType !== type)) {
    // Resolve the production URL from the API, rather than guessing the edition.
    void router.replace({path: paperIssuePath(type, props.id), query: route.query, hash: route.hash})
    return
  }
  updateMetadata(route.path, value)
}, {immediate: true})
const coverRatio = ref<number>()
const coverRetry = ref(false)
const coverFailed = ref(false)
const coverPreview = computed(() => data.value?.cover && !coverRetry.value
    ? paperCover(data.value.cover, 'reader') : undefined)
const previewRatio = computed(() => coverRatio.value
    ?? (data.value?.type === 'newton' ? 'var(--paper-cover-frame)' : 'var(--paper-ratio)'))

function readCover(event: Event) {
  const img = event.currentTarget as HTMLImageElement
  if (img.naturalWidth && img.naturalHeight) coverRatio.value = img.naturalWidth / img.naturalHeight
}

watch(() => props.id, () => {
  readerMounted.value = false
  coverRatio.value = undefined
  coverRetry.value = false
  coverFailed.value = false
})
</script>
<template>
  <div class="reader-page tw:grid tw:content-start tw:gap-section tw:page-container tw:min-h-reader-min-height tw:mx-auto tw:pt-12 tw:pb-section" :aria-busy="status === 'loading'">
    <BaseButton class="tw:justify-self-start tw:gap-2" :to="archivePath">
      <AppIcon name="chevron_left"/>
      К архиву
    </BaseButton>
    <template v-if="data">
      <header class="reader-heading tw:flex tw:flex-col tw:gap-3 tw:items-start tw:content:flex-row tw:content:justify-between">
        <div class="tw:min-w-0 tw:content:flex-1">
          <h1>{{ data.title }}</h1>
          <time v-if="data.date" :datetime="data.date">{{ formatEditorialDate(data.date) }}</time>
        </div>
        <PdfDownloadButton v-if="data.pdf" :key="'download-' + id" :url="data.pdf" :issue-id="id" class="tw:content:flex-none"/>
      </header>
      <div class="issue" :style="{ '--issue-preview-ratio': previewRatio }">
        <div v-if="!readerMounted && (data.cover || data.pdf)" class="pdf-sheet pdf-sheet--preview" :class="{ 'editorial-shimmer': !data.cover || coverFailed }">
          <DecodedImage v-if="data.cover && !coverFailed" :src="coverPreview?.src ?? data.cover"
                        :srcset="coverPreview?.srcset" :sizes="coverPreview?.sizes" :fallback-src="coverPreview ? data.cover : undefined"
                        :alt="data.title" fetchpriority="high" @load="readCover" @fallback="coverRetry = true" @error="coverFailed = true"/>
        </div>
        <PdfReader @vue:mounted="readerMounted = true" @cover-load="readCover" v-if="data.pdf" :key="id" :url="data.pdf"
                   :cover="coverFailed ? undefined : data.cover" :cover-retry="coverRetry"
                   @cover-fallback="coverRetry = true" @cover-error="coverFailed = true"/>
        <p v-else role="alert">Файл выпуска недоступен.</p>
      </div>
    </template>
    <template v-else-if="status === 'loading'">
      <div class="reader-heading tw:flex tw:flex-col tw:gap-3 tw:items-start tw:content:flex-row tw:content:justify-between" aria-hidden="true">
        <div class="editorial-skeleton__copy tw:w-full tw:min-w-0 tw:content:flex-1">
          <span class="editorial-skeleton__line"/>
          <span class="editorial-skeleton__line editorial-skeleton__line--short"/>
        </div>
        <span class="editorial-skeleton__line issue__download-placeholder tw:content:flex-none"/>
      </div>
      <div class="issue" aria-hidden="true">
        <div class="pdf-sheet pdf-sheet--preview editorial-shimmer"/>
      </div>
    </template>
    <PageStatus v-else-if="status === 'missing'" title="Выпуск не найден" variant="reader" embedded :back-to="archivePath" back-label="К архиву"/>
    <ContentStatus v-else :loading="false" error :empty="false" @load="load"/>
  </div>
</template>
