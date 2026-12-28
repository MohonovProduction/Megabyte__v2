<script setup lang="ts">
import BaseButton from '@/components/atoms/BaseButton.vue'
import {computed, nextTick, onMounted, onScopeDispose, ref, shallowRef, watch} from 'vue'
import {getDocument, GlobalWorkerOptions, type PDFDocumentLoadingTask, type PDFDocumentProxy} from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import PdfSheet from '@/components/atoms/PdfSheet.vue'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import {paperCover} from '@/utils/responsiveImage'
import IconButton from '@/components/atoms/IconButton.vue'
import {adjacentPage, bookLayout, bookShift, bookTurnPlan, bufferedGroups, groupIndex, pageGroups, type ReaderMode} from '@/utils/pdfReader'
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
type TurnPlan = NonNullable<ReturnType<typeof bookTurnPlan>>
const turn = ref<{ from: number; to: number; page: number; direction: -1 | 1; plan: TurnPlan; fromHeight: number; toHeight: number }>()
const turnBusy = ref(false)
const bookBase = activeGroup
const stageStyle = computed(() => {
  const pending = turn.value
  const shift = bookShift(bookLayout(groups.value, activeGroup.value, paired.value))
  return {
    '--pdf-book-shift': `${shift}%`,
    ...(pending ? {
      '--pdf-book-shift-from': `${pending.plan.fromShift}%`,
      '--pdf-book-shift-to': `${pending.plan.toShift}%`,
      '--pdf-book-height-from': `${pending.fromHeight}px`,
      '--pdf-book-height-to': `${pending.toHeight}px`,
    } : {}),
  }
})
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

function bufferedGroupsReady(indices: number[]) {
  return indices.every(index => {
    const group = pages.value?.querySelector<HTMLElement>(`[data-pdf-group="${index}"]`)
    return group && !group.querySelector('[aria-busy="true"], .pdf-sheet__error')
  })
}

function waitForBufferedGroups(indices: number[]) {
  const root = pages.value
  if (!root || bufferedGroupsReady(indices)) return Promise.resolve()
  // Both faces must be ready before a physical turn. Slow or failed pages
  // fall back to normal navigation instead of animating an empty sheet.
  return new Promise<void>(resolve => {
    readyResolve = resolve
    readyObserver = new MutationObserver(() => {
      if (bufferedGroupsReady(indices)) cancelWait()
    })
    readyObserver.observe(root, {subtree: true, attributes: true, attributeFilter: ['aria-busy'], childList: true})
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
  const from = activeGroup.value
  await waitForBufferedGroups([from, target])
  if (request !== turnRevision || mode.value !== 'flip') return
  if (reducedMotion.value || !bufferedGroupsReady([from, target])) {
    turnBusy.value = false
    await restorePosition(page)
    return
  }
  const plan = bookTurnPlan(groups.value, from, target, paired.value)
  const sourceBox = pages.value?.querySelector<HTMLElement>(`[data-pdf-group="${from}"]`)
  const targetBox = pages.value?.querySelector<HTMLElement>(`[data-pdf-group="${target}"]`)
  if (!plan || !sourceBox || !targetBox) {
    turnBusy.value = false
    await restorePosition(page)
    return
  }
  turn.value = {from, to: target, page, direction, plan,
    fromHeight: sourceBox.offsetHeight, toHeight: targetBox.offsetHeight}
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

function isTurningSheet(group: number, page: number) {
  return turn.value?.from === group && page === turn.value.plan.front
}

function isReverseFace(group: number, page: number) {
  return turn.value?.to === group && page === turn.value.plan.back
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
    <div ref="toolbar" class="pdf-reader__toolbar tw:flex tw:flex-wrap tw:justify-between tw:items-center tw:gap-2 tw:p-2 tw:rounded-card tw:bg-paper">
      <div class="pdf-reader__modes tw:flex tw:flex-wrap tw:items-center tw:gap-2" role="group" aria-label="Режим просмотра">
        <IconButton v-for="option in modes" :key="option.value" :icon="option.icon" :label="option.label"
                    :title="option.label" variant="segment" :pressed="mode === option.value" @click="mode = option.value"/>
      </div>
      <div class="pdf-reader__navigation tw:flex tw:items-center tw:gap-2" role="group" aria-label="Навигация по страницам">
        <IconButton icon="chevron_left" label="Предыдущая страница" :disabled="activeGroup === 0" :busy="turnBusy" @click="navigate(-1)"/>
        <output class="pdf-reader__counter" :aria-live="mode === 'flip' ? 'polite' : 'off'">{{ pageLabel }}</output>
        <IconButton icon="chevron_right" label="Следующая страница" :disabled="activeGroup === groups.length - 1" :busy="turnBusy" @click="navigate(1)"/>
      </div>
    </div>
    <div v-if="mode === 'flip'" ref="pages" class="pdf-book tw:relative tw:min-w-0 tw:isolate tw:overflow-clip" role="region" aria-label="Перелистывание выпуска"
         tabindex="0" :aria-busy="turnBusy" :data-turning="turn ? String(turn.direction) : undefined"
         @pointerdown="beginSwipe" @pointerup="finishSwipe" @pointercancel="gesture = undefined">
      <div class="pdf-book__stage tw:relative tw:min-w-0" :style="stageStyle" :class="{ 'pdf-book__stage--turn': turn }"
           :data-turn-kind="turn?.plan.kind">
        <div v-for="group in bookGroups" :key="group.index" class="pdf-reader__pages pdf-book__spread tw:grid tw:min-w-0"
             :data-pdf-group="group.index" :data-book-layout="bookLayout(groups, group.index, paired)"
             :aria-hidden="group.index !== bookBase" :inert="group.index !== bookBase"
             :class="{
            'pdf-reader__pages--spread tw:grid-cols-2 tw:items-start': paired,
            'pdf-book__spread--base': group.index === bookBase,
            'pdf-book__spread--incoming': turn?.to === group.index,
            'pdf-book__spread--buffer': group.index !== bookBase && turn?.to !== group.index,
          }">
          <PdfSheet v-for="page in group.pages" :key="page" :pdf="pdf" :page="page" :initial-ratio="initialRatio"
                    :data-pdf-page="page" :class="{
              'pdf-book__sheet--turn': isTurningSheet(group.index, page),
              'pdf-book__sheet--reverse': isReverseFace(group.index, page),
              'pdf-book__sheet--forward': (isTurningSheet(group.index, page) || isReverseFace(group.index, page)) && turn?.direction === 1,
              'pdf-book__sheet--backward': (isTurningSheet(group.index, page) || isReverseFace(group.index, page)) && turn?.direction === -1,
            }" :cover="page === 1 && !coverFailed ? cover : undefined" :cover-retry="coverRetry || retry"
                    @cover-fallback="fallBackCover" @cover-error="failCover" @animationend="onTurnEnd"/>
        </div>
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
.pdf-reader__counter {
  color: var(--text-muted);
  font: var(--type-meta);
  text-align: center;
}

.pdf-reader__sheet--solo {
  grid-column: 1 / -1;
  inline-size: calc((100% - var(--space-3)) / 2);
  justify-self: center;
}

.pdf-book {
  --pdf-book-static-layer: 1;
  --pdf-turn-layer: 2;
  touch-action: pan-y pinch-zoom;
}

/* A book always has two equal slots with a shared spine. A closed cover
   centers by moving the whole coordinate system, never by resizing a page. */
.pdf-book__stage {
  transform: translateX(var(--pdf-book-shift));
}

.pdf-book__stage--turn {
  animation: pdf-book-shift var(--motion-flip) var(--motion-symmetric) both;
}

.pdf-book__spread[data-book-layout="front"] > .pdf-sheet {
  grid-column: 2;
}

.pdf-book__spread[data-book-layout="back"] > .pdf-sheet {
  grid-column: 1;
}

.pdf-book__spread--buffer, .pdf-book__spread--incoming {
  position: absolute;
  inset: 0 0 auto;
  pointer-events: none;
}

.pdf-book__spread--buffer {
  /* Canvas sets its own visibility once rendered. Opacity on the spread
     isolates the complete buffer without disabling intersection rendering. */
  opacity: 0;
}

/* Stationary old leaf stays over the underlying destination until the
   reverse face of the turning leaf settles onto it. Orthographic rotation
   keeps the page height stable even at the edge-on midpoint. */
.pdf-book__spread--base > .pdf-sheet {
  z-index: var(--pdf-book-static-layer);
}

.pdf-book__spread > .pdf-book__sheet--turn, .pdf-book__spread > .pdf-book__sheet--reverse {
  z-index: var(--pdf-turn-layer);
  backface-visibility: hidden;
  animation-duration: var(--motion-flip);
  animation-timing-function: var(--motion-symmetric);
  animation-fill-mode: both;
}

/* Keep the leaf's lighting independent of its rotation. A transparent
   shadow at both endpoints avoids a flash when either physical face is
   mounted or removed; both faces share the same light envelope. */
.pdf-book__spread > .pdf-book__sheet--turn::after,
.pdf-book__spread > .pdf-book__sheet--reverse::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  box-shadow: var(--shadow-paper);
  opacity: 0;
  animation: pdf-leaf-shadow var(--motion-flip) var(--motion-symmetric) both;
}

@keyframes pdf-leaf-shadow {
  0%, 100% { opacity: 0; }
  40%, 60% { opacity: 1; }
}

.pdf-book__sheet--turn.pdf-book__sheet--forward {
  transform-origin: left center;
  animation-name: pdf-page-turn-forward;
}

.pdf-book__sheet--turn.pdf-book__sheet--backward {
  transform-origin: right center;
  animation-name: pdf-page-turn-backward;
}

.pdf-book__sheet--reverse.pdf-book__sheet--forward {
  transform-origin: right center;
  animation-name: pdf-page-back-forward;
}

.pdf-book__sheet--reverse.pdf-book__sheet--backward {
  transform-origin: left center;
  animation-name: pdf-page-back-backward;
}

/* At compact widths the next page is behind the outgoing one: the leaf
   leaves the visible half of the book, without rendering a phantom slot. */
[data-turn-kind="single"] .pdf-book__sheet--turn.pdf-book__sheet--forward {
  animation-name: pdf-page-turn-single-forward;
}

[data-turn-kind="single"] .pdf-book__sheet--turn.pdf-book__sheet--backward {
  animation-name: pdf-page-turn-single-backward;
}

@keyframes pdf-book-shift {
  from {
    transform: translateX(var(--pdf-book-shift-from));
    block-size: var(--pdf-book-height-from);
  }
  to {
    transform: translateX(var(--pdf-book-shift-to));
    block-size: var(--pdf-book-height-to);
  }
}

@keyframes pdf-page-turn-forward {
  from { transform: rotateY(0); }
  to { transform: rotateY(-180deg); }
}

@keyframes pdf-page-turn-backward {
  from { transform: rotateY(0); }
  to { transform: rotateY(180deg); }
}

@keyframes pdf-page-back-forward {
  from { transform: rotateY(180deg); }
  to { transform: rotateY(0); }
}

@keyframes pdf-page-back-backward {
  from { transform: rotateY(-180deg); }
  to { transform: rotateY(0); }
}

@keyframes pdf-page-turn-single-forward {
  from { transform: rotateY(0); }
  to { transform: rotateY(-90deg); }
}

@keyframes pdf-page-turn-single-backward {
  from { transform: rotateY(0); }
  to { transform: rotateY(90deg); }
}
</style>
