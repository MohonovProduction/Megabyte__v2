<script setup lang="ts">
import {useRoute, useRouter} from 'vue-router'
import {updateMetadata} from '@/utils/pageMetadata'
import {computed, ref, watch, toRef, shallowRef} from 'vue'
import {useRouteResource} from '@/composables/useRouteResource'
import {fetchIssue} from '@/api/content'
import {formatEditorialDate} from '@/utils/editorialContent'
import PageStatus from '@/components/molecules/PageStatus.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import PdfDownloadButton from '@/components/molecules/PdfDownloadButton.vue'
import PdfToolbarSkeleton from '@/components/atoms/PdfToolbarSkeleton.vue'
import BaseButton from '@/components/atoms/BaseButton.vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import {paperCover} from '@/utils/responsiveImage'
import {paperCatalogPath, paperIssuePath, paperType} from '@/utils/paperRoutes'

// Keep loading in the page while the PDF code is fetched. The same toolbar
// placeholder is handed over to the reader when the PDF document starts loading.
const PdfReader = shallowRef<typeof import('@/components/molecules/PdfReader.vue')['default']>()
const readerChunkStatus = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')

async function loadReader() {
  if (PdfReader.value || readerChunkStatus.value === 'loading') return
  readerChunkStatus.value = 'loading'
  try {
    PdfReader.value = (await import('@/components/molecules/PdfReader.vue')).default
    readerChunkStatus.value = 'ready'
  } catch {
    readerChunkStatus.value = 'error'
  }
}
const props = defineProps<{ id: string }>()
const {data, status, load} = useRouteResource(toRef(props, 'id'), fetchIssue)
const route = useRoute()
const router = useRouter()
const issueType = computed(() => paperType(data.value?.type) ?? paperType(route.meta.paperType))
const archivePath = computed(() => paperCatalogPath(issueType.value))
watch(() => data.value?.pdf, url => {
  if (url) void loadReader()
}, {immediate: true})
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
    ?? (issueType.value === 'newton' ? 'var(--paper-cover-frame)' : 'var(--paper-ratio)'))

function readCover(event: Event) {
  const img = event.currentTarget as HTMLImageElement
  if (img.naturalWidth && img.naturalHeight) coverRatio.value = img.naturalWidth / img.naturalHeight
}

watch(() => props.id, () => {
  coverRatio.value = undefined
  coverRetry.value = false
  coverFailed.value = false
})
</script>
<template>
  <div class="reader-page paper-reader-page tw:grid tw:content-start tw:gap-section tw:page-container tw:min-h-reader-min-height tw:mx-auto tw:pt-12 tw:pb-section" :aria-busy="status === 'loading' || Boolean(data?.pdf && !PdfReader && readerChunkStatus !== 'error')">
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
        <template v-if="data.pdf && !PdfReader && readerChunkStatus !== 'error'">
          <PdfToolbarSkeleton/>
          <p class="sr-only" role="status">Загружаем просмотр выпуска</p>
        </template>
        <div v-if="(!data.pdf || !PdfReader) && (data.cover || (data.pdf && readerChunkStatus !== 'error'))" class="pdf-sheet pdf-sheet--preview" :class="{ 'editorial-shimmer': !data.cover || coverFailed }">
          <DecodedImage v-if="data.cover && !coverFailed" :src="coverPreview?.src ?? data.cover"
                        :srcset="coverPreview?.srcset" :sizes="coverPreview?.sizes" :fallback-src="coverPreview ? data.cover : undefined"
                        :alt="data.title" fetchpriority="high" @load="readCover" @fallback="coverRetry = true" @error="coverFailed = true"/>
        </div>
        <component :is="PdfReader" v-if="data.pdf && PdfReader" @cover-load="readCover" :key="id" :url="data.pdf"
                   :cover="coverFailed ? undefined : data.cover" :cover-retry="coverRetry"
                   @cover-fallback="coverRetry = true" @cover-error="coverFailed = true"/>
        <div v-else-if="data.pdf && readerChunkStatus === 'error'" class="pdf-reader__error">
          <p role="alert">Не удалось загрузить просмотр выпуска.</p>
          <BaseButton @click="loadReader">Попробовать ещё раз</BaseButton>
          <a class="reader-link" :href="data.pdf">Открыть PDF</a>
        </div>
        <p v-else-if="!data.pdf" role="alert">Файл выпуска недоступен.</p>
      </div>
    </template>
    <template v-else-if="status === 'loading'">
      <div class="reader-heading tw:flex tw:flex-col tw:gap-3 tw:items-start tw:content:flex-row tw:content:justify-between" aria-hidden="true">
        <div class="tw:w-full tw:min-w-0 tw:content:flex-1">
          <div class="issue__text-placeholder tw:grid tw:items-center tw:type-display">
            <span class="editorial-skeleton__line"/>
          </div>
          <div class="issue__text-placeholder tw:grid tw:items-center">
            <span class="editorial-skeleton__line editorial-skeleton__line--short"/>
          </div>
        </div>
        <div class="issue__download-placeholder tw:grid tw:relative tw:content:flex-none">
          <BaseButton disabled class="tw:invisible">
            <AppIcon name="download"/>
            Скачать PDF
          </BaseButton>
          <span class="editorial-shimmer tw:rounded-pill"/>
        </div>
      </div>
      <div class="issue" :style="{ '--issue-preview-ratio': previewRatio }" aria-hidden="true">
        <PdfToolbarSkeleton/>
        <div class="pdf-sheet pdf-sheet--preview editorial-shimmer"/>
      </div>
    </template>
    <PageStatus v-else-if="status === 'missing'" title="Выпуск не найден" variant="reader" embedded :back-to="archivePath" back-label="К архиву"/>
    <ContentStatus v-else :loading="false" error :empty="false" @load="load"/>
  </div>
</template>

<style scoped>
/* The issue, its navigation and its heading share one responsive content track. */
.paper-reader-page {
  grid-template-columns: minmax(0, var(--reader-cover-width));
  justify-content: center;
}

.paper-reader-page :deep(.reader-heading) {
  width: 100%;
}

.paper-reader-page .issue {
  width: 100%;
}

/* Reserve the title/date line boxes with their actual responsive fonts. */
.issue__text-placeholder {
  block-size: 1lh;
}

/* The invisible design-system button supplies the real download control size. */
.issue__download-placeholder > .editorial-shimmer {
  position: absolute;
  inset: 0;
}
</style>
