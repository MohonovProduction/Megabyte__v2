<script setup lang="ts">
import BaseButton from '@/components/atoms/BaseButton.vue'
import {computed, nextTick, onMounted, onScopeDispose, ref, shallowRef, watch} from 'vue'
import {getDocument, GlobalWorkerOptions, type PDFDocumentLoadingTask, type PDFDocumentProxy} from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import PdfSheet from '@/components/atoms/PdfSheet.vue'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import {paperCover} from '@/utils/responsiveImage'
import IconButton from '@/components/atoms/IconButton.vue'
import {adjacentPage, bufferedGroups, groupIndex, pageGroups, type ReaderMode} from '@/utils/pdfReader'
import {contentCompactQuery} from '@/utils/breakpoints'
import {cancelWheelInertia} from '@/utils/wheelScroll'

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
const paired = computed(() => mode.value !== 'single' && !compact.value)
const groups = computed(() => pageGroups(pdf.value?.numPages ?? 0, paired.value))
const activeGroup = computed(() => groupIndex(groups.value, activePage.value))
const bookGroups = computed(() => bufferedGroups(groups.value, activeGroup.value))
const turn = ref<{ from: number; to: number; page: number; direction: -1 | 1 }>()
const turnBusy = ref(false)
const bookBase = computed(() => turn.value?.to ?? activeGroup.value)
const reducedMotion = ref(false)
const soloPages = computed(() => new Set(pageGroups(pdf.value?.numPages ?? 0, true)
    .filter(group => group.length === 1).flat()))
const pageLabel = computed(() => {
  const group = groups.value[activeGroup.value] ?? [1]
  return group.length === 2
      ? `Страницы ${group[0]}–${group[1]} из ${pdf.value?.numPages ?? 0}`
      : `Страница ${group[0]} из ${pdf.value?.numPages ?? 0}`
})

const modes: { value: ReaderMode; label: string; icon: string }[] = [
  {value: 'single', label: 'Одна страница', icon: 'article'},
  {value: 'spread', label: 'Две страницы', icon: 'menu_book'},
  {value: 'flip', label: 'Перелистывание', icon: 'auto_stories'},
]

let frame = 0
let restoring = false
let revision = 0
let media: MediaQueryList | undefined
let motionMedia: MediaQueryList | undefined
let turnRevision = 0
let turnTimer = 0
let readyObserver: MutationObserver | undefined
let readyTimer = 0
let readyResolve: (() => void) | undefined
let gesture: { id: number; x: number; y: number } | undefined
let lastWidth = 0
let lastHeight = 0

function sheetFor(page: number) {
  return pages.value?.querySelector<HTMLElement>(`[data-pdf-page="${page}"]`)
}

function readingLine() {
  // Only the site header may cover document content now. Use its stable
  // inset, rather than its animated (hide-on-scroll) bounding rectangle.
  const header = reader.value?.closest('.site-shell')?.querySelector<HTMLElement>('.header')
  if (!header) return 0
  return Math.max(0, (parseFloat(getComputedStyle(header).top) || 0) + header.offsetHeight)
}

function readerOnscreen() {
  const box = reader.value?.getBoundingClientRect()
  return Boolean(box && box.top < window.innerHeight && box.bottom > 0)
}

function updatePosition() {
  if (restoring || mode.value === 'flip' || !pages.value || !readerOnscreen()) return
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
  frame = requestAnimationFrame(() => {
    frame = 0;
    updatePosition()
  })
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
  const controls = toolbar.value?.getBoundingClientRect()
  const controlsVisible = controls && controls.top >= readingLine() && controls.bottom < window.innerHeight
  await nextTick()
  if (request !== revision) return
  const align = () => {
    const sheet = sheetFor(page)?.getBoundingClientRect()
    if (!scroll || !sheet) return
    // In book mode every turn takes place in the same slot. Do not scroll
    // the in-flow toolbar away when a reader is operating it at the top.
    if (controlsVisible && (mode.value === 'flip' || page === 1) && offset === 0 && sheet.top >= readingLine()) return
    const delta = sheet.top - readingLine() + offset * sheet.height
    if (Math.abs(delta) >= 1) {
      cancelWheelInertia()
      window.scrollBy({top: delta, behavior: 'instant'})
    }
  }
  align()
  // The layout can shift when Vue swaps the page tree or the browser adjusts
  // its scroll anchor. Re-align to the intended page before reading scroll
  // events again, not to the previous toolbar's position.
  requestAnimationFrame(() => {
    if (request !== revision) return
    align()
    requestAnimationFrame(() => {
      if (request !== revision) return
      align()
      requestAnimationFrame(() => {
        if (request === revision) restoring = false
      })
    })
  })
}

watch(mode, () => {
  const offset = readingOffset()
  cancelTurn()
  void restorePosition(activePage.value, offset, readerOnscreen())
})

function changeCompact() {
  const next = media?.matches ?? false
  if (next === compact.value) return
  const offset = readingOffset()
  const inView = readerOnscreen()
  cancelTurn()
  compact.value = next
  if (mode.value !== 'single') void restorePosition(activePage.value, offset, inView)
}

function resizeReader() {
  const width = window.innerWidth, height = window.innerHeight
  if (width === lastWidth && height === lastHeight) return
  lastWidth = width
  lastHeight = height
  // Changes between widths within one breakpoint also change the PDF height.
  if (!restoring && readerOnscreen()) {
    const offset = readingOffset()
    cancelTurn()
    void restorePosition(activePage.value, offset)
  }
}

function cancelWait() {
  readyObserver?.disconnect()
  readyObserver = undefined
  window.clearTimeout(readyTimer)
  readyResolve?.()
  readyResolve = undefined
}

function cancelTurn() {
  turnRevision++
  cancelWait()
  window.clearTimeout(turnTimer)
  turn.value = undefined
  turnBusy.value = false
  gesture = undefined
}

function finishTurn() {
  const pending = turn.value
  if (!pending) return
  window.clearTimeout(turnTimer)
  turn.value = undefined
  turnBusy.value = false
  void restorePosition(pending.page)
}

function changeMotion() {
  reducedMotion.value = motionMedia?.matches ?? false
  if (reducedMotion.value && turn.value) finishTurn()
}

function waitForBufferedGroup(index: number) {
  const buffer = pages.value?.querySelector<HTMLElement>(`[data-pdf-group="${index}"]`)
  if (!buffer || !buffer.querySelector('[aria-busy="true"]')) return Promise.resolve()
  // Neighbor canvases are normally pre-rendered. A slow page must not lock
  // navigation indefinitely: reveal its loading/error state after a short wait.
  return new Promise<void>(resolve => {
    readyResolve = resolve
    readyObserver = new MutationObserver(() => {
      if (!buffer.querySelector('[aria-busy="true"]')) cancelWait()
    })
    readyObserver.observe(buffer, {subtree: true, attributes: true, attributeFilter: ['aria-busy']})
    readyTimer = window.setTimeout(cancelWait, 800)
  })
}

async function turnBook(page: number, direction: -1 | 1) {
  if (turnBusy.value) return
  if (reducedMotion.value) {
    await restorePosition(page)
    return
  }
  const target = groupIndex(groups.value, page)
  const request = ++turnRevision
  turnBusy.value = true
  await waitForBufferedGroup(target)
  if (request !== turnRevision || mode.value !== 'flip') return
  if (reducedMotion.value) {
    turnBusy.value = false
    await restorePosition(page)
    return
  }
  turn.value = {from: activeGroup.value, to: target, page, direction}
  await nextTick()
  if (request !== turnRevision) return
  // Animation end is authoritative. A timeout is a fallback if the browser
  // removes/reduces an animation while a turn is in progress.
  const turningSheet = pages.value?.querySelector<HTMLElement>('.pdf-book__sheet--turn')
  const duration = turningSheet ? parseFloat(getComputedStyle(turningSheet).animationDuration) * 1000 : 0
  turnTimer = window.setTimeout(finishTurn, duration + 100)
}

function onTurnEnd(event: AnimationEvent) {
  if (event.animationName.startsWith('pdf-page-turn')) finishTurn()
}

function isTurningSheet(group: number, page: number, spread: number[]) {
  return turn.value?.from === group && page === (turn.value.direction === 1 ? spread.at(-1) : spread[0])
}

function navigate(direction: -1 | 1) {
  if (turnBusy.value) return
  const page = adjacentPage(groups.value, activePage.value, direction)
  if (page === activePage.value) return
  if (mode.value === 'flip') void turnBook(page, direction)
  else void restorePosition(page)
}

function beginSwipe(event: PointerEvent) {
  if (event.pointerType === 'mouse' || !event.isPrimary || turnBusy.value) return
  gesture = {id: event.pointerId, x: event.clientX, y: event.clientY}
}

function finishSwipe(event: PointerEvent) {
  if (!gesture || gesture.id !== event.pointerId) return
  const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y
  gesture = undefined
  if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.4) navigate(dx < 0 ? 1 : -1)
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
  cancelTurn()
  disposeTask()
  status.value = 'loading'
  activePage.value = 1
  initialRatio.value = undefined
  const task = getDocument({url: props.url})
  loadingTask = task
  try {
    const document = await task.promise
    if (task !== loadingTask) return
    // Reserve all page slots using this issue's real format. Individual pages
    // can refine their own ratio when they approach the viewport.
    const first = await document.getPage(1).catch(() => undefined)
    if (task !== loadingTask) return
    if (first) {
      const {width, height} = first.getViewport({scale: 1})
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
  motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)')
  changeMotion()
  motionMedia.addEventListener('change', changeMotion)
  lastWidth = window.innerWidth
  lastHeight = window.innerHeight
  window.addEventListener('resize', resizeReader, {passive: true})
  window.addEventListener('scroll', schedulePosition, {passive: true})
  void load()
})
onScopeDispose(() => {
  cancelTurn()
  disposeTask()
  media?.removeEventListener('change', changeCompact)
  motionMedia?.removeEventListener('change', changeMotion)
  window.removeEventListener('resize', resizeReader)
  window.removeEventListener('scroll', schedulePosition)
  cancelAnimationFrame(frame)
  revision++
})
</script>

<template>
  <section v-if="pdf && status === 'ready'" ref="reader" class="pdf-reader tw:grid tw:min-w-0 tw:gap-3" aria-label="Просмотр выпуска" @keydown="onKeydown">
    <div ref="toolbar" class="pdf-reader__toolbar tw:flex tw:flex-wrap tw:justify-between tw:items-center tw:gap-2 tw:p-2 tw:rounded-card tw:bg-paper tw:shadow-header">
      <div class="pdf-reader__modes tw:flex tw:flex-wrap tw:items-center tw:gap-2" role="group" aria-label="Режим просмотра">
        <IconButton v-for="option in modes" :key="option.value" :icon="option.icon" :label="option.label"
                    :title="option.label" variant="segment" :pressed="mode === option.value" @click="mode = option.value"/>
      </div>
      <div class="pdf-reader__navigation tw:flex tw:items-center tw:gap-2" role="group" aria-label="Навигация по страницам">
        <IconButton icon="chevron_left" label="Предыдущая страница" :disabled="activeGroup === 0" :busy="turnBusy" @click="navigate(-1)"/>
        <output class="pdf-reader__counter" :aria-live="mode === 'flip' ? 'polite' : 'off'">{{ pageLabel }}</output>
        <IconButton icon="chevron_right" label="Следующая страница" :disabled="activeGroup === groups.length - 1" :busy="turnBusy" @click="navigate(1)"/>
      </div>
      <p v-if="mode === 'spread' && compact" class="pdf-reader__hint">
        На узком экране страницы показаны по одной. Поверните устройство для разворота.
      </p>
      <p v-if="mode === 'flip'" class="pdf-reader__hint">Листайте кнопками, стрелками клавиатуры или горизонтальным
        жестом.</p>
    </div>
    <div v-if="mode === 'flip'" ref="pages" class="pdf-book tw:relative tw:min-w-0 tw:isolate tw:overflow-clip" role="region" aria-label="Перелистывание выпуска"
         tabindex="0" :aria-busy="turnBusy" :data-turning="turn ? String(turn.direction) : undefined"
         @pointerdown="beginSwipe" @pointerup="finishSwipe" @pointercancel="gesture = undefined">
      <div v-for="group in bookGroups" :key="group.index" class="pdf-reader__pages pdf-book__spread tw:grid tw:min-w-0 tw:gap-3"
           :data-pdf-group="group.index" :aria-hidden="group.index !== bookBase" :inert="group.index !== bookBase"
           :class="{
          'pdf-reader__pages--spread tw:grid-cols-2 tw:items-start': paired,
          'pdf-book__spread--base': group.index === bookBase,
          'pdf-book__spread--outgoing': turn?.from === group.index,
          'pdf-book__spread--buffer': group.index !== bookBase && turn?.from !== group.index,
        }">
        <PdfSheet v-for="page in group.pages" :key="page" :pdf="pdf" :page="page" :initial-ratio="initialRatio"
                  :data-pdf-page="page" :class="{
            'pdf-reader__sheet--solo': paired && soloPages.has(page),
            'pdf-book__sheet--turn': isTurningSheet(group.index, page, group.pages),
            'pdf-book__sheet--forward': isTurningSheet(group.index, page, group.pages) && turn?.direction === 1,
            'pdf-book__sheet--backward': isTurningSheet(group.index, page, group.pages) && turn?.direction === -1,
          }" :cover="page === 1 && !coverFailed ? cover : undefined" :cover-retry="coverRetry || retry"
                  @cover-fallback="fallBackCover" @cover-error="failCover" @animationend="onTurnEnd"/>
      </div>
    </div>
    <div v-else ref="pages" class="pdf-reader__pages tw:grid tw:min-w-0 tw:gap-3" :class="{ 'pdf-reader__pages--spread tw:grid-cols-2 tw:items-start': paired }">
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
.pdf-reader__counter, .pdf-reader__hint {
  color: var(--text-muted);
  font: var(--type-meta);
}

.pdf-reader__counter {
  text-align: center;
}

.pdf-reader__hint {
  flex-basis: 100%;
  margin: 0;
}

.pdf-reader__sheet--solo {
  grid-column: 1 / -1;
  inline-size: calc((100% - var(--space-3)) / 2);
  justify-self: center;
}

.pdf-book {
  --pdf-turn-layer: 1;
  touch-action: pan-y pinch-zoom;
}

.pdf-book__spread {
  perspective: var(--cover-tilt-depth);
  transform-style: preserve-3d;
}

.pdf-book__spread--buffer, .pdf-book__spread--outgoing {
  position: absolute;
  inset: 0 0 auto;
  pointer-events: none;
}

.pdf-book__spread--buffer {
  visibility: hidden;
}

.pdf-book__spread--outgoing {
  z-index: var(--pdf-turn-layer);
}

.pdf-book__spread--outgoing .pdf-sheet:not(.pdf-book__sheet--turn) {
  animation: pdf-page-reveal var(--motion-flip) var(--motion-symmetric) both;
}

.pdf-book__sheet--turn {
  backface-visibility: hidden;
  box-shadow: var(--shadow-paper);
  animation-duration: var(--motion-flip);
  animation-timing-function: var(--motion-symmetric);
  animation-fill-mode: both;
}

.pdf-book__sheet--forward {
  transform-origin: left center;
  animation-name: pdf-page-turn-forward;
}

.pdf-book__sheet--backward {
  transform-origin: right center;
  animation-name: pdf-page-turn-backward;
}

@keyframes pdf-page-turn-forward {
  from {
    transform: rotateY(0);
  }
  to {
    transform: rotateY(-180deg);
  }
}

@keyframes pdf-page-turn-backward {
  from {
    transform: rotateY(0);
  }
  to {
    transform: rotateY(180deg);
  }
}

@keyframes pdf-page-reveal {
  0%, 45% {
    opacity: 1;
  }
  100% {
    opacity: 0;
  }
}
</style>
