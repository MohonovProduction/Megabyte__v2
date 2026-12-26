<script setup lang="ts">
import BaseButton from '@/components/atoms/BaseButton.vue'
import { computed, nextTick, onMounted, onScopeDispose, ref, shallowRef, watch } from 'vue'
import { getDocument, GlobalWorkerOptions, type PDFDocumentLoadingTask, type PDFDocumentProxy } from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import PdfSheet from '@/components/atoms/PdfSheet.vue'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import { paperCover } from '@/utils/responsiveImage'
import IconButton from '@/components/atoms/IconButton.vue'
import SegmentedControl from '@/components/molecules/SegmentedControl.vue'
import { adjacentPage, groupIndex, pageGroups, type ReaderMode } from '@/utils/pdfReader'
import { contentCompactQuery } from '@/utils/breakpoints'

GlobalWorkerOptions.workerSrc = worker
const props = defineProps<{ url: string; cover?: string; coverRetry?: boolean }>()
const emit = defineEmits<{ coverLoad: [event: Event]; coverFallback: []; coverError: [] }>()
const pdf = shallowRef<PDFDocumentProxy>()
const status = ref<'loading' | 'ready' | 'error'>('loading')
const initialRatio = ref<number>()
const coverFailed = ref(false)
const retry = ref(false)
const coverPreview = computed(() => props.cover && !props.coverRetry && !retry.value
  ? paperCover(props.cover, 'reader') : undefined)
watch(() => props.cover, () => {
  coverFailed.value = false
  retry.value = false
})

function fallBackCover() {
  retry.value = true
  emit('coverFallback')
}

function failCover() {
  coverFailed.value = true
  emit('coverError')
}
let loadingTask: PDFDocumentLoadingTask | undefined

const reader = ref<HTMLElement>()
const toolbar = ref<HTMLElement>()
const pages = ref<HTMLElement>()
const mode = ref<ReaderMode>('single')
const activePage = ref(1)
const compact = ref(false)
const paired = computed(() => mode.value === 'spread' && !compact.value)
const groups = computed(() => pageGroups(pdf.value?.numPages ?? 0, paired.value))
const activeGroup = computed(() => groupIndex(groups.value, activePage.value))
const soloPages = computed(() => new Set(pageGroups(pdf.value?.numPages ?? 0, true)
  .filter(group => group.length === 1).flat()))
const pageLabel = computed(() => {
  const group = groups.value[activeGroup.value] ?? [1]
  return group.length === 2
    ? `Страницы ${group[0]}–${group[1]} из ${pdf.value?.numPages ?? 0}`
    : `Страница ${group[0]} из ${pdf.value?.numPages ?? 0}`
})

const modes: { value: ReaderMode; label: string }[] = [
  { value: 'single', label: 'Одна страница' },
  { value: 'spread', label: 'Две страницы' },
]

let frame = 0
let restoring = false
let revision = 0
let media: MediaQueryList | undefined

function sheetFor(page: number) {
  return pages.value?.querySelector<HTMLElement>(`[data-pdf-page="${page}"]`)
}

function readingLine() {
  // The line just below the sticky toolbar is the current reading position.
  return Math.max(0, toolbar.value?.getBoundingClientRect().bottom ?? 0)
}

function readerOnscreen() {
  const box = reader.value?.getBoundingClientRect()
  return Boolean(box && box.top < window.innerHeight && box.bottom > 0)
}

function updatePosition() {
  if (restoring || !pages.value || !readerOnscreen()) return
  const line = readingLine()
  const sheets = [...pages.value.querySelectorAll<HTMLElement>('[data-pdf-page]')]
  const visible = sheets.filter(sheet => {
    const box = sheet.getBoundingClientRect()
    return box.bottom > line && box.top < window.innerHeight
  })
  // Choose the first visible row; in a spread preserve an already selected
  // right-hand page whenever it is still within the same row.
  const first = visible[0]
  if (!first) return
  const top = first.getBoundingClientRect().top
  const current = sheetFor(activePage.value)
  if (current && visible.includes(current) && Math.abs(current.getBoundingClientRect().top - top) < 1) return
  activePage.value = Number(first.dataset.pdfPage)
}

function schedulePosition() {
  if (frame) return
  frame = requestAnimationFrame(() => { frame = 0; updatePosition() })
}

function readingOffset() {
  const sheet = sheetFor(activePage.value)?.getBoundingClientRect()
  if (!sheet || !sheet.height) return 0
  return Math.max(0, Math.min(1, (readingLine() - sheet.top) / sheet.height))
}

async function restorePosition(page: number, offset = 0, scroll = true) {
  const request = ++revision
  restoring = true
  activePage.value = page
  await nextTick()
  if (request !== revision) return
  if (scroll) {
    const sheet = sheetFor(page)?.getBoundingClientRect()
    if (sheet && toolbar.value) {
      // The toolbar moves into its sticky position when scrolling to a distant
      // page; use its final offset, not its current pre-stick viewport rect.
      const stickyBottom = parseFloat(getComputedStyle(toolbar.value).top) + toolbar.value.offsetHeight
      window.scrollBy({ top: sheet.top - stickyBottom + offset * sheet.height, behavior: 'instant' })
    }
  }
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (request === revision) restoring = false
  }))
}

watch(mode, () => {
  const offset = readingOffset()
  void restorePosition(activePage.value, offset, readerOnscreen())
})

function changeCompact() {
  const next = media?.matches ?? false
  if (next === compact.value) return
  const offset = readingOffset()
  const inView = readerOnscreen()
  compact.value = next
  if (mode.value === 'spread') void restorePosition(activePage.value, offset, inView)
}

function navigate(direction: -1 | 1) {
  const page = adjacentPage(groups.value, activePage.value, direction)
  if (page !== activePage.value) void restorePosition(page)
}

function onKeydown(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    navigate(event.key === 'ArrowLeft' ? -1 : 1)
  }
}

function disposeTask() {
  const task = loadingTask
  loadingTask = undefined
  if (task) void task.destroy().catch(() => undefined)
}

async function load() {
  disposeTask()
  status.value = 'loading'
  activePage.value = 1
  initialRatio.value = undefined
  const task = getDocument({ url: props.url })
  loadingTask = task
  try {
    const document = await task.promise
    if (task !== loadingTask) return
    // Reserve all page slots using this issue's real format. Individual pages
    // can refine their own ratio when they approach the viewport.
    const first = await document.getPage(1).catch(() => undefined)
    if (task !== loadingTask) return
    if (first) {
      const { width, height } = first.getViewport({ scale: 1 })
      if (width > 0 && height > 0) initialRatio.value = width / height
    }
    pdf.value = document
    status.value = 'ready'
  } catch {
    if (task === loadingTask) status.value = 'error'
  }
}

onMounted(() => {
  media = window.matchMedia(contentCompactQuery)
  compact.value = media.matches
  media.addEventListener('change', changeCompact)
  window.addEventListener('scroll', schedulePosition, { passive: true })
  void load()
})
onScopeDispose(() => {
  disposeTask()
  media?.removeEventListener('change', changeCompact)
  window.removeEventListener('scroll', schedulePosition)
  cancelAnimationFrame(frame)
  revision++
})
</script>

<template>
  <section v-if="pdf && status === 'ready'" ref="reader" class="pdf-reader" aria-label="Просмотр выпуска" @keydown="onKeydown">
    <div ref="toolbar" class="pdf-reader__toolbar">
      <SegmentedControl v-model="mode" label="Режим просмотра" :options="modes"/>
      <div class="pdf-reader__navigation" role="group" aria-label="Навигация по страницам">
        <IconButton icon="chevron_left" label="Предыдущая страница" :disabled="activeGroup === 0" @click="navigate(-1)"/>
        <output class="pdf-reader__counter" aria-live="off">{{ pageLabel }}</output>
        <IconButton icon="chevron_right" label="Следующая страница" :disabled="activeGroup === groups.length - 1" @click="navigate(1)"/>
      </div>
      <p v-if="mode === 'spread' && compact" class="pdf-reader__hint">
        На узком экране страницы показаны по одной. Поверните устройство для разворота.
      </p>
    </div>
    <div ref="pages" class="pdf-reader__pages" :class="{ 'pdf-reader__pages--spread': paired }">
      <PdfSheet v-for="page in pdf.numPages" :key="page" :pdf="pdf" :page="page" :initial-ratio="initialRatio"
        :data-pdf-page="page" :class="{ 'pdf-reader__sheet--solo': paired && soloPages.has(page) }"
        :cover="page === 1 && !coverFailed ? cover : undefined" :cover-retry="coverRetry || retry"
        @cover-fallback="fallBackCover" @cover-error="failCover"/>
    </div>
  </section>
  <template v-else>
    <div v-if="(cover && !coverFailed) || status === 'loading'" class="pdf-sheet pdf-sheet--preview"
      :class="{ 'editorial-shimmer': !cover || coverFailed }">
      <DecodedImage v-if="cover && !coverFailed" :src="coverPreview?.src ?? cover"
        :srcset="coverPreview?.srcset" :sizes="coverPreview?.sizes" :fallback-src="coverPreview ? cover : undefined"
        alt="Обложка выпуска" fetchpriority="high"
        @load="emit('coverLoad', $event)" @fallback="fallBackCover" @error="failCover"/>
    </div>
    <p v-if="status === 'loading'" class="sr-only" role="status">Загружаем страницы выпуска</p>
    <div v-else class="pdf-reader__error">
      <p role="alert">Не удалось показать выпуск.</p>
      <BaseButton type="button" @click="load">Попробовать ещё раз</BaseButton>
      <a class="reader-link" :href="url">Открыть PDF</a>
    </div>
  </template>
</template>

<style scoped>
.pdf-reader, .pdf-reader__pages {
  display: grid;
  min-inline-size: 0;
  gap: var(--space-3);
}
.pdf-reader__toolbar {
  position: sticky;
  top: calc(var(--header-top) + var(--header-height) + var(--space-2));
  z-index: var(--layer-sticky);
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2);
  border-radius: var(--radius-card);
  background: var(--color-surface);
  box-shadow: var(--shadow-header);
}
.pdf-reader__navigation {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.pdf-reader__counter, .pdf-reader__hint {
  color: var(--color-muted);
  font: var(--type-meta);
}
.pdf-reader__counter { text-align: center; }
.pdf-reader__hint { flex-basis: 100%; margin: 0; }
.pdf-reader__pages--spread {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
}
.pdf-reader__sheet--solo {
  grid-column: 1 / -1;
  inline-size: calc((100% - var(--space-3)) / 2);
  justify-self: center;
}
</style>
