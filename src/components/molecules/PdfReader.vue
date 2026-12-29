<script setup lang="ts">
import BaseButton from '@/components/atoms/BaseButton.vue'
import {computed, nextTick, onMounted, onScopeDispose, ref, shallowRef, watch} from 'vue'
import {getDocument, GlobalWorkerOptions, type PDFDocumentLoadingTask, type PDFDocumentProxy} from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import PdfSheet from '@/components/atoms/PdfSheet.vue'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import {paperCover} from '@/utils/responsiveImage'
import IconButton from '@/components/atoms/IconButton.vue'
import SegmentedControl from '@/components/molecules/SegmentedControl.vue'
import PdfToolbarSkeleton from '@/components/atoms/PdfToolbarSkeleton.vue'
import {useReaderPanelsStore} from '@/stores/readerPanels'
import {milliseconds} from '@/utils/motion'
import {adjacentPage, bookLayout, bookShift, bookTurnPlan, bufferedGroups, groupIndex, pageGroups, type ReaderMode} from '@/utils/pdfReader'
import {contentCompactQuery} from '@/utils/breakpoints'
import {cancelWheelInertia, scrollReaderTo} from '@/utils/wheelScroll'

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
const panels = useReaderPanelsStore()
const hasHost = ref(false)
const inViewport = ref(false)
const fullscreen = ref(false)
const fullscreenPreparing = ref(false)
const fullscreenFallbackOpening = ref(false)
const fullscreenHeight = ref(0)
const navigation = ref<HTMLElement>()
const standalone = computed(() => !hasHost.value || fullscreen.value)
const navVisible = computed(() => inViewport.value || fullscreen.value)
let viewObserver: IntersectionObserver | undefined
let exitOpener: HTMLElement | undefined
let entryPage = 1
let entryOffset = 0
let entryScroll = 0
let originalOverflow = ''
let exitingFullscreen = false
let nativeFullscreen = false
let suppressPageClick = false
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
const counterReserve = computed(() => {
  const count = pdf.value?.numPages ?? 0
  // Reserve the widest possible spread label for this issue, also on solo covers.
  const digits = '8'.repeat(String(count).length)
  return `Страницы ${digits}–${digits} из ${count}`
})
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
let cancelSmooth: (() => void) | undefined
let smoothScrolling = false
let snapshotAnimation: Animation[] = []
let snapshots: HTMLCanvasElement[] = []
const snapshotTargets = new Map<HTMLElement, string>()
const snapshotWaiters = new Map<HTMLCanvasElement, () => void>()
let fullscreenVeil: HTMLElement | undefined
let fullscreenBarSnapshot: HTMLElement | undefined

function markNavigation(active: boolean) {
  if (hasHost.value) panels.navigationActive = active
}

function sheetFor(page: number) {
  return pages.value?.querySelector<HTMLElement>(`[data-pdf-page="${page}"]`)
}

function readingLine() {
  if (fullscreen.value) return pages.value?.getBoundingClientRect().top ?? 0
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
  const bottom = fullscreen.value ? pages.value.getBoundingClientRect().bottom : window.innerHeight
  const sheets = [...pages.value.querySelectorAll<HTMLElement>('[data-pdf-page]')]
  const visible = sheets.filter(sheet => {
    const box = sheet.getBoundingClientRect()
    return box.bottom > line && box.top < bottom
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

function stopSmoothNavigation() {
  cancelSmooth?.()
  cancelSmooth = undefined
  smoothScrolling = false
}

function clearSnapshots() {
  for (const cancel of snapshotWaiters.values()) cancel()
  snapshotWaiters.clear()
  for (const animation of snapshotAnimation) animation.cancel()
  snapshotAnimation = []
  fullscreenVeil?.remove()
  fullscreenVeil = undefined
  fullscreenBarSnapshot?.remove()
  fullscreenBarSnapshot = undefined
  fullscreenPreparing.value = false
  fullscreenFallbackOpening.value = false
  for (const [target, opacity] of snapshotTargets) target.style.opacity = opacity
  snapshotTargets.clear()
  for (const image of snapshots) { image.remove(); image.width = image.height = 0 }
  snapshots = []
}

function interruptNavigation(event: Event) {
  if (event instanceof KeyboardEvent && !['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) return
  clearSnapshots()
  if (!smoothScrolling) return
  revision++
  stopSmoothNavigation()
  restoring = false
  markNavigation(false)
  schedulePosition()
}

function capturePages(allowFullscreen = false) {
  clearSnapshots()
  if (reducedMotion.value || (!allowFullscreen && fullscreen.value) || !pages.value || !readerOnscreen()) return []
  const bottom = fullscreen.value ? pages.value.getBoundingClientRect().bottom : window.innerHeight
  const visible = [...pages.value.querySelectorAll<HTMLElement>('[data-pdf-page]')]
    .filter(sheet => {
      const box = sheet.getBoundingClientRect()
      return !sheet.closest('.pdf-book__spread--buffer, .pdf-book__spread--incoming') &&
        box.bottom > readingLine() && box.top < bottom
    }).slice(0, 2)
  return visible.flatMap(sheet => {
    const canvas = sheet.querySelector('canvas')
    if (!canvas || !canvas.width || getComputedStyle(canvas).visibility !== 'visible') return []
    const rect = sheet.getBoundingClientRect()
    const image = document.createElement('canvas')
    image.width = canvas.width; image.height = canvas.height
    image.getContext('2d')?.drawImage(canvas, 0, 0)
    image.className = 'pdf-mode-snapshot'
    image.setAttribute('aria-hidden', 'true')
    Object.assign(image.style, {position:'fixed', top: rect.top + 'px', left: rect.left + 'px',
      width: rect.width + 'px', height: rect.height + 'px', pointerEvents:'none',
      zIndex:'var(--layer-toc)', transformOrigin:'top left'})
    document.body.append(image)
    snapshots.push(image)
    return [{image, rect, page: Number(sheet.dataset.pdfPage)}]
  })
}

function restoreSnapshotTarget(target: HTMLElement) {
  if (!snapshotTargets.has(target)) return
  target.style.opacity = snapshotTargets.get(target) ?? ''
  snapshotTargets.delete(target)
}

// A completed morph is still an opaque page until the actual PDF canvas (or
// its error state) has finished rendering. Never replace it with a loading
// placeholder on a fixed timeout. Interruption and detachment release the wait.
function waitForSnapshotTarget(image: HTMLCanvasElement, target: HTMLElement) {
  return new Promise<boolean>(resolve => {
    const finish = (ready: boolean) => {
      observer.disconnect()
      snapshotWaiters.delete(image)
      resolve(ready)
    }
    const check = () => {
      if (!image.isConnected || !target.isConnected) finish(false)
      else if (target.getAttribute('aria-busy') !== 'true') finish(true)
    }
    const observer = new MutationObserver(check)
    snapshotWaiters.set(image, () => finish(false))
    observer.observe(target, {attributes: true, attributeFilter: ['aria-busy']})
    if (reader.value) observer.observe(reader.value, {childList: true, subtree: true})
    check()
  })
}

function animateCaptured(captured: ReturnType<typeof capturePages>) {
  for (const {image, rect, page} of captured) {
    if (!image.isConnected) continue
    const target = sheetFor(page)
    const to = target?.getBoundingClientRect()
    const visibleTarget = target && to && !target.closest('.pdf-book__spread--buffer, .pdf-book__spread--incoming') &&
      to.bottom > readingLine() && to.top < (fullscreen.value ? pages.value?.getBoundingClientRect().bottom ?? window.innerHeight : window.innerHeight)
    if (visibleTarget) {
      snapshotTargets.set(target, target.style.opacity)
      target.style.opacity = '0'
    }
    const style = getComputedStyle(reader.value ?? document.documentElement)
    const duration = milliseconds(style.getPropertyValue('--motion-panel'))
    const easing = style.getPropertyValue('--motion-easing').trim()
    const transform = to && rect.width && rect.height
      ? `translate(${to.left - rect.left}px, ${to.top - rect.top}px) scale(${to.width / rect.width}, ${to.height / rect.height})`
      : 'none'
    const animation = image.animate([{transform:'none',opacity:1},{transform,opacity:1}], {duration,easing,fill:'forwards'})
    snapshotAnimation.push(animation)
    const remove = () => {
      // A cancelled animation may settle after a new capture of the same sheet.
      if (!snapshots.includes(image)) return
      if (target) restoreSnapshotTarget(target)
      image.remove(); image.width = image.height = 0
      snapshots = snapshots.filter(value => value !== image)
    }
    void animation.finished.then(async () => {
      if (!image.isConnected) return
      if (visibleTarget) {
        // Reveal the fully opaque destination underneath the still-opaque
        // snapshot before fading the snapshot alone. Two reciprocal opacity
        // animations would expose up to 25% of the background at midpoint.
        do {
          if (!await waitForSnapshotTarget(image, target) || !image.isConnected) {remove(); return}
          restoreSnapshotTarget(target)
          await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
          if (!image.isConnected) return
          if (!target.isConnected) {remove(); return}
        } while (target.getAttribute('aria-busy') === 'true')
      }
      const fadeTiming = {duration:milliseconds(style.getPropertyValue('--motion-feedback')),easing,fill:'forwards'} as const
      const fade = image.animate([{opacity:1},{opacity:0}], fadeTiming)
      snapshotAnimation.push(fade)
      void fade.finished.then(remove,remove)
    }, remove)
  }
}

async function restorePosition(page: number, offset = 0, scroll = true, smooth = false, anchor?: number,
                               captured: ReturnType<typeof capturePages> = []) {
  const request = ++revision
  stopSmoothNavigation()
  restoring = true
  markNavigation(true)
  activePage.value = page
  const controls = toolbar.value?.getBoundingClientRect()
  const controlsVisible = controls && controls.top >= readingLine() && controls.bottom < window.innerHeight
  await nextTick()
  if (request !== revision) return
  const finish = () => {
    if (request !== revision) return
    smoothScrolling = false
    cancelSmooth = undefined
    restoring = false
    markNavigation(false)
  }
  if (fullscreen.value) {
    if (mode.value === 'flip' || !pages.value) { finish(); return }
    const host = pages.value
    const row = sheetFor(page)?.closest<HTMLElement>('.pdf-fullscreen-row')
    if (!row) { finish(); return }
    const top = row.offsetTop
    if (smooth && !reducedMotion.value && Math.abs(host.scrollTop - top) >= 1) {
      smoothScrolling = true
      const done = () => { window.clearTimeout(timer); host.removeEventListener('scrollend',done); finish() }
      const timer = window.setTimeout(done, milliseconds(getComputedStyle(host).getPropertyValue('--motion-panel')) * 2 + 100)
      host.addEventListener('scrollend',done,{once:true})
      cancelSmooth = () => { window.clearTimeout(timer); host.removeEventListener('scrollend',done); host.scrollTo({top:host.scrollTop,behavior:'instant'}) }
      host.scrollTo({top,behavior:'smooth'})
    } else {host.scrollTo({top,behavior:'instant'});finish()}
    return
  }
  const delta = () => {
    const sheet = sheetFor(page)?.getBoundingClientRect()
    if (!scroll || !sheet) return 0
    // Do not move the document when a flip takes place in its current visible slot.
    if (anchor === undefined && controlsVisible && (mode.value === 'flip' || page === 1) && offset === 0 && sheet.top >= readingLine()) return 0
    return sheet.top - (anchor ?? readingLine()) + offset * sheet.height
  }
  if (smooth && !reducedMotion.value && Math.abs(delta()) >= 1) {
    smoothScrolling = true
    let corrections = 0
    const complete = () => {
      if (request !== revision) return
      const correction = delta()
      // A late PDF ratio can move the target while it approaches the viewport.
      if (Math.abs(correction) >= 2 && corrections++ < 2) {
        cancelSmooth = scrollReaderTo(window.scrollY + correction, complete)
      } else finish()
    }
    cancelSmooth = scrollReaderTo(window.scrollY + delta(),complete)
    return
  }
  const align = () => {
    const distance = delta()
    if (Math.abs(distance) >= 1) {
      cancelWheelInertia()
      window.scrollBy({top: distance, behavior: 'instant'})
    }
  }
  // Compensate layout changes before paint, then transition only the visible page surfaces.
  align()
  requestAnimationFrame(() => {
    if (request !== revision) return
    align()
    if (captured.length) animateCaptured(captured)
    requestAnimationFrame(() => {
      if (request !== revision) return
      align()
      requestAnimationFrame(finish)
    })
  })
}

watch(mode, () => {
  const sheet = sheetFor(activePage.value)?.getBoundingClientRect()
  const visible = sheet && sheet.bottom > readingLine() && sheet.top < window.innerHeight
  const offset = visible ? readingOffset() : 0
  const anchor = visible ? Math.max(sheet.top, readingLine()) : undefined
  const captured = capturePages()
  cancelTurn()
  void restorePosition(activePage.value, offset, readerOnscreen(), false, anchor, captured)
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
  markNavigation(false)
  gesture = undefined
}

function finishTurn() {
  const pending = turn.value
  if (!pending) return
  window.clearTimeout(turnTimer)
  turn.value = undefined
  turnBusy.value = false
  // A physical turn takes place in the same slot. Do not scroll the document
  // just because the next leaf has a different page number.
  void restorePosition(pending.page, 0, false)
}

function changeMotion() {
  reducedMotion.value = motionMedia?.matches ?? false
  if (reducedMotion.value) {
    clearSnapshots()
    if (turn.value) finishTurn()
  }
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
    await restorePosition(page, 0, false)
    return
  }
  const target = groupIndex(groups.value, page)
  const request = ++turnRevision
  turnBusy.value = true
  markNavigation(true)
  const from = activeGroup.value
  await waitForBufferedGroups([from, target])
  if (request !== turnRevision || mode.value !== 'flip') return
  if (reducedMotion.value || !bufferedGroupsReady([from, target])) {
    turnBusy.value = false
    await restorePosition(page, 0, false)
    return
  }
  const plan = bookTurnPlan(groups.value, from, target, paired.value)
  const sourceBox = pages.value?.querySelector<HTMLElement>(`[data-pdf-group="${from}"]`)
  const targetBox = pages.value?.querySelector<HTMLElement>(`[data-pdf-group="${target}"]`)
  if (!plan || !sourceBox || !targetBox) {
    turnBusy.value = false
    await restorePosition(page, 0, false)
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
  clearSnapshots()
  if (mode.value === 'flip') void turnBook(page, direction)
  else void restorePosition(page, 0, true, true)
}

function beginSwipe(event: PointerEvent) {
  if (!event.isPrimary || turnBusy.value) { suppressPageClick = true; return }
  suppressPageClick = false
  gesture = {id: event.pointerId, x: event.clientX, y: event.clientY}
}

function finishSwipe(event: PointerEvent) {
  if (!gesture || gesture.id !== event.pointerId) return
  const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y
  gesture = undefined
  suppressPageClick = Math.abs(dx) > 8 || Math.abs(dy) > 8
  if (mode.value === 'flip' && event.pointerType !== 'mouse' && Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.4) navigate(dx < 0 ? 1 : -1)
}

function cancelSwipe() {
  gesture = undefined
  suppressPageClick = true
}

function pageClick(event: MouseEvent) {
  if (fullscreen.value || suppressPageClick || turnBusy.value) return
  const target = event.target as HTMLElement
  const sheet = target.closest<HTMLElement>('[data-pdf-page]')
  if (!sheet || target.closest('a,button,input,[role="button"]')) return
  const page = Number(sheet.dataset.pdfPage)
  if (page) activePage.value = page
  void enterFullscreen()
}

function observeReader() {
  viewObserver?.disconnect()
  if (!pages.value) {inViewport.value = false; return}
  viewObserver = new IntersectionObserver(([entry]) => {
    inViewport.value = Boolean(entry?.isIntersecting && entry.intersectionRect.height > 0)
  })
  viewObserver.observe(pages.value)
}

watch(pages, observeReader, {flush:'post'})
watch([inViewport, fullscreen, hasHost, status], () => {
  if (!hasHost.value) return
  panels.readerVisible = inViewport.value && status.value === 'ready'
  panels.fullscreen = fullscreen.value
}, {immediate:true})

function fullscreenTiming() {
  const style = getComputedStyle(reader.value ?? document.documentElement)
  return {
    duration: milliseconds(style.getPropertyValue('--motion-panel')),
    easing: style.getPropertyValue('--motion-easing').trim(),
  }
}

function fadeOpening(host: HTMLElement) {
  // Native fullscreen already supplies an opaque, theme-matched backdrop.
  // Never reset that surface (or the teleported live hot bar) to transparent
  // after the asynchronous browser request has painted them.
  const fade = fullscreenFallbackOpening.value
  fullscreenFallbackOpening.value = false
  if (!fade || reducedMotion.value || !host.animate) return
  const timing = fullscreenTiming()
  if (!timing.duration) return
  const background = getComputedStyle(host).getPropertyValue('--color-background').trim()
  snapshotAnimation.push(host.animate([{backgroundColor:'transparent'}, {backgroundColor:background}], timing))
}

function captureFullscreenBar() {
  const bar = navigation.value
  if (!bar || !bar.getClientRects().length) return
  const rect = bar.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  // A non-interactive visual copy keeps the outgoing controls visible above
  // the exit veil while Vue returns the real bar to the app's panel stack.
  const copy = bar.cloneNode(true) as HTMLElement
  copy.classList.remove('pdf-reader__navigation', 'pdf-reader__navigation--standalone')
  copy.classList.add('pdf-fullscreen-bar-snapshot')
  copy.querySelector('.pdf-reader__counter')?.classList.replace('pdf-reader__counter', 'pdf-fullscreen-bar-snapshot__counter')
  for (const node of copy.querySelectorAll('[aria-live]')) node.removeAttribute('aria-live')
  copy.setAttribute('aria-hidden', 'true')
  copy.inert = true
  copy.removeAttribute('id')
  for (const node of copy.querySelectorAll('[id]')) node.removeAttribute('id')
  Object.assign(copy.style, {
    position:'fixed', inset:'auto', top:rect.top+'px', left:rect.left+'px',
    width:rect.width+'px', height:rect.height+'px', margin:'0', maxInlineSize:'none',
    transform:'none', translate:'none', opacity:'1', pointerEvents:'none',
    zIndex:'calc(var(--layer-reader-fullscreen) + 2)',
  })
  document.body.append(copy)
  fullscreenBarSnapshot = copy
}

function releaseFullscreenBar(copy: HTMLElement | undefined) {
  if (!copy || fullscreenBarSnapshot !== copy || !copy.isConnected) return
  // The actual bar is now visible in its final stack; fade only the outgoing
  // visual copy, as with the PDF sheet handoff.
  const style = getComputedStyle(reader.value ?? document.documentElement)
  const timing = {duration:milliseconds(style.getPropertyValue('--motion-feedback')),easing:style.getPropertyValue('--motion-easing').trim()}
  const animation = copy.animate([{opacity:1},{opacity:0}], {...timing,fill:'forwards'})
  snapshotAnimation.push(animation)
  const remove = () => {copy.remove(); if (fullscreenBarSnapshot === copy) fullscreenBarSnapshot = undefined}
  void animation.finished.then(remove,remove)
}

function createExitVeil(captured: ReturnType<typeof capturePages>) {
  if (reducedMotion.value || !reader.value?.animate) return
  captureFullscreenBar()
  const veil = document.createElement('div')
  veil.className = 'pdf-fullscreen-veil'
  veil.setAttribute('aria-hidden','true')
  Object.assign(veil.style,{
    position:'fixed',inset:'0',background:'var(--color-background)',
    pointerEvents:'none',zIndex:'var(--layer-reader-fullscreen)',
  })
  document.body.append(veil)
  fullscreenVeil = veil
  for (const {image} of captured) image.style.zIndex = 'calc(var(--layer-reader-fullscreen) + 1)'
}

function fadeExitVeil() {
  const veil = fullscreenVeil
  if (!veil?.isConnected) return
  const animation = veil.animate([{opacity:1},{opacity:0}],fullscreenTiming())
  snapshotAnimation.push(animation)
  const copy = fullscreenBarSnapshot
  const remove = () => {veil.remove(); if (fullscreenVeil === veil) fullscreenVeil = undefined}
  void animation.finished.then(() => {
    remove()
    requestAnimationFrame(() => releaseFullscreenBar(copy))
  }, remove)
}

async function enterFullscreen() {
  const host = reader.value
  if (fullscreen.value || exitingFullscreen || !host || status.value !== 'ready') return
  const captured = capturePages()
  cancelTurn()
  stopSmoothNavigation()
  markNavigation(true)
  entryPage = activePage.value
  entryOffset = readingOffset()
  entryScroll = window.scrollY
  fullscreenHeight.value = host.offsetHeight
  exitOpener = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
  originalOverflow = document.documentElement.style.overflow
  document.documentElement.style.overflow = 'hidden'
  const requestNative = Boolean(document.fullscreenEnabled && host.requestFullscreen)
  fullscreenPreparing.value = captured.length > 0
  fullscreenFallbackOpening.value = !requestNative && !reducedMotion.value
  fullscreen.value = true
  nativeFullscreen = false
  // The snapshots must be inside the native fullscreen top layer, not a body sibling.
  for (const {image} of captured) host.append(image)
  // Start the optional native request synchronously during the user's click.
  const request = requestNative ? host.requestFullscreen().then(() => {
    if (!fullscreen.value || !host.isConnected) {
      if (document.fullscreenElement === host) void document.exitFullscreen().catch(() => undefined)
    } else nativeFullscreen = document.fullscreenElement === host
  }).catch(() => undefined) : Promise.resolve()
  await nextTick()
  await request
  if (!fullscreen.value || !host.isConnected || exitingFullscreen) return
  await restorePosition(entryPage)
  fadeOpening(host)
  // The destination is hidden from the very first fullscreen layout frame.
  // Once its specific sheet(s) are masked by animateCaptured, release the
  // temporary layout gate in the same rendering turn.
  animateCaptured(captured)
  fullscreenPreparing.value = false
  navigation.value?.querySelector<HTMLElement>('[data-pdf-fullscreen-exit]')?.focus({preventScroll:true})
}

async function exitFullscreen() {
  if (!fullscreen.value || exitingFullscreen) return
  exitingFullscreen = true
  const page = activePage.value
  cancelTurn()
  stopSmoothNavigation()
  markNavigation(true)
  const captured = capturePages(true)
  createExitVeil(captured)
  if (document.fullscreenElement === reader.value) await document.exitFullscreen().catch(() => undefined)
  nativeFullscreen = false
  fullscreen.value = false
  document.documentElement.style.overflow = originalOverflow
  await nextTick()
  if (page === entryPage) {
    window.scrollTo({top:entryScroll, behavior:'instant'})
    await restorePosition(page,entryOffset,true,false,
      Math.max(readingLine(),sheetFor(page)?.getBoundingClientRect().top ?? readingLine()),captured)
  } else await restorePosition(page,0,true,false,undefined,captured)
  fadeExitVeil()
  if (exitOpener?.isConnected) exitOpener.focus({preventScroll:true})
  exitingFullscreen = false
}

function fullscreenChanged() {
  if (fullscreen.value && nativeFullscreen && document.fullscreenElement !== reader.value) void exitFullscreen()
}

function fullscreenKeys(event: KeyboardEvent) {
  if (!fullscreen.value) return
  if (event.key === 'Escape') {event.preventDefault(); void exitFullscreen(); return}
  if (event.key !== 'Tab') return
  const focusable = [...(reader.value?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], [tabindex="0"]') ?? [])]
    .filter(element => element.getClientRects().length && !element.closest('[inert]') &&
      (navigation.value?.contains(element) || element.closest('[data-pdf-page]')?.getAttribute('data-pdf-page') === String(activePage.value)))
  if (!focusable.length) return
  const first=focusable[0],last=focusable.at(-1)!
  if (event.shiftKey && (document.activeElement === first || !reader.value?.contains(document.activeElement))) {
    event.preventDefault();last.focus()
  } else if (!event.shiftKey && (document.activeElement === last || !reader.value?.contains(document.activeElement))) {
    event.preventDefault();first.focus()
  }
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
  clearSnapshots()
  cancelTurn()
  disposeTask()
  status.value = 'loading'
  activePage.value = 1
  initialRatio.value = undefined
  const task = getDocument({url: props.url, wasmUrl: new URL(import.meta.env.BASE_URL + 'pdfjs/wasm/', window.location.href).href})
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
  hasHost.value = Boolean(document.getElementById('pdf-hotbar-host'))
  window.addEventListener('wheel', interruptNavigation, {passive:true,capture:true})
  window.addEventListener('touchstart', interruptNavigation, {passive:true,capture:true})
  window.addEventListener('pointerdown', interruptNavigation, {passive:true,capture:true})
  window.addEventListener('keydown', interruptNavigation, true)
  window.addEventListener('keydown', fullscreenKeys, true)
  document.addEventListener('fullscreenchange', fullscreenChanged)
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
  stopSmoothNavigation()
  clearSnapshots()
  viewObserver?.disconnect()
  if (hasHost.value) {panels.readerVisible = false; panels.fullscreen = false; panels.navigationActive = false}
  if (fullscreen.value) {
    document.documentElement.style.overflow = originalOverflow
    if (document.fullscreenElement === reader.value) void document.exitFullscreen().catch(() => undefined)
  }
  window.removeEventListener('wheel', interruptNavigation, true)
  window.removeEventListener('touchstart', interruptNavigation, true)
  window.removeEventListener('pointerdown', interruptNavigation, true)
  window.removeEventListener('keydown', interruptNavigation, true)
  window.removeEventListener('keydown', fullscreenKeys, true)
  document.removeEventListener('fullscreenchange', fullscreenChanged)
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
  <div v-if="pdf && status === 'ready'" class="pdf-reader-shell tw:min-w-0" :style="fullscreen ? {minBlockSize: fullscreenHeight + 'px'} : undefined">
  <section ref="reader" class="pdf-reader tw:grid tw:min-w-0 tw:gap-3" :class="{ 'pdf-reader--fullscreen': fullscreen, 'pdf-reader--fullscreen-preparing': fullscreenPreparing, 'pdf-reader--fullscreen-fallback-opening': fullscreenFallbackOpening }"
           :style="{ '--pdf-fullscreen-ratio': initialRatio }" :role="fullscreen ? 'dialog' : undefined"
           :aria-modal="fullscreen ? true : undefined" aria-label="Просмотр выпуска" @keydown="onKeydown">
    <div v-show="!fullscreen" ref="toolbar" class="pdf-reader__toolbar tw:flex tw:flex-wrap tw:justify-between tw:items-center tw:gap-2 tw:p-2 tw:rounded-card tw:bg-paper">
      <SegmentedControl v-model="mode" class="pdf-reader__modes" label="Режим просмотра" variant="icons" :options="modes"/>
      <IconButton icon="fullscreen" label="На весь экран" title="На весь экран" @click="enterFullscreen"/>
    </div>
    <Teleport :to="'#pdf-hotbar-host'" :disabled="standalone">
      <Transition name="pdf-hotbar">
        <div v-show="!standalone || navVisible" ref="navigation"
             class="pdf-reader__navigation tw:flex tw:items-center tw:gap-2 tw:p-2 tw:bg-paper tw:rounded-pill tw:shadow-floating-panel tw:min-w-0"
             :class="{ 'pdf-reader__navigation--standalone': standalone }" role="group" aria-label="Навигация по страницам" @keydown.stop="onKeydown">
          <IconButton icon="chevron_left" label="Предыдущая страница" :disabled="activeGroup === 0" :busy="turnBusy" @click="navigate(-1)"/>
          <output class="pdf-reader__counter tw:min-w-0" aria-live="polite">
            <span class="pdf-reader__counter-reserve" aria-hidden="true">{{ counterReserve }}</span>
            <span>{{ pageLabel }}</span>
          </output>
          <IconButton icon="chevron_right" label="Следующая страница" :disabled="activeGroup === groups.length - 1" :busy="turnBusy" @click="navigate(1)"/>
          <IconButton v-if="fullscreen" icon="fullscreen_exit" label="Выйти из полноэкранного режима" data-pdf-fullscreen-exit @click="exitFullscreen"/>
        </div>
      </Transition>
    </Teleport>
    <div v-if="mode === 'flip'" ref="pages" class="pdf-book tw:relative tw:min-w-0 tw:isolate tw:overflow-clip" role="region" aria-label="Перелистывание выпуска"
         tabindex="0" :aria-busy="turnBusy" :data-turning="turn ? String(turn.direction) : undefined"
         @pointerdown="beginSwipe" @pointerup="finishSwipe" @pointercancel="cancelSwipe" @click="pageClick">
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
    <div v-else-if="fullscreen" ref="pages" class="pdf-fullscreen-scroll" @scroll.passive="schedulePosition"
         @pointerdown="beginSwipe" @pointerup="finishSwipe" @pointercancel="cancelSwipe" @click="pageClick">
      <div v-for="group in groups" :key="group[0]" class="pdf-fullscreen-row tw:flex tw:items-center tw:justify-center tw:gap-3"
           :class="{ 'pdf-fullscreen-row--paired': group.length === 2 }">
        <PdfSheet v-for="page in group" :key="page" :pdf="pdf" :page="page" :initial-ratio="initialRatio"
                  :data-pdf-page="page" :cover="page === 1 && !coverFailed ? cover : undefined" :cover-retry="coverRetry || retry"
                  @cover-fallback="fallBackCover" @cover-error="failCover"/>
      </div>
    </div>
    <div v-else ref="pages" class="pdf-reader__pages tw:grid tw:min-w-0 tw:gap-3" :class="{ 'pdf-reader__pages--spread tw:grid-cols-2 tw:items-start': paired }"
         @pointerdown="beginSwipe" @pointerup="finishSwipe" @pointercancel="cancelSwipe" @click="pageClick">
      <PdfSheet v-for="page in pdf.numPages" :key="page" :pdf="pdf" :page="page" :initial-ratio="initialRatio"
                :data-pdf-page="page" :class="{ 'pdf-reader__sheet--solo': paired && soloPages.has(page) }"
                :cover="page === 1 && !coverFailed ? cover : undefined" :cover-retry="coverRetry || retry"
                @cover-fallback="fallBackCover" @cover-error="failCover"/>
    </div>
  </section>
  </div>
  <template v-else>
    <PdfToolbarSkeleton v-if="status === 'loading'"/>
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
.pdf-reader__counter, .pdf-fullscreen-bar-snapshot__counter {
  color: var(--text-muted);
  font: var(--type-meta);
  text-align: center;
  display: grid;
  font-variant-numeric: tabular-nums;
}

.pdf-reader__counter > span, .pdf-fullscreen-bar-snapshot__counter > span {
  grid-area: 1 / 1;
}

.pdf-reader__counter-reserve {
  visibility: hidden;
}

.pdf-reader__sheet--solo {
  grid-column: 1 / -1;
  inline-size: calc((100% - var(--space-3)) / 2);
  justify-self: center;
}

.pdf-reader__navigation {
  inline-size: max-content;
  max-inline-size: 100%;
}

/* The mobile reader and menu share one outer control height; retain the
   44px page buttons and horizontal padding, even in the fullscreen snapshot. */
@media (max-width: 800px) {
  .pdf-reader__navigation, .pdf-fullscreen-bar-snapshot {
    padding-block: calc((var(--mobile-floating-control-size) - var(--size-tap)) / 2);
    min-block-size: var(--mobile-floating-control-size);
  }
}

.pdf-reader__navigation--standalone {
  position: fixed;
  inset: auto max(var(--space-4), env(safe-area-inset-right)) var(--player-edge) max(var(--space-4), env(safe-area-inset-left));
  inline-size: max-content;
  max-inline-size: calc(100% - var(--space-8));
  margin-inline: auto;
  z-index: var(--layer-player);
}

.pdf-hotbar-enter-active, .pdf-hotbar-leave-active {
  transition: opacity var(--motion-player-enter) var(--motion-easing), transform var(--motion-player-enter) var(--motion-easing);
}

.pdf-hotbar-enter-from, .pdf-hotbar-leave-to {
  opacity: 0;
  transform: translateY(var(--space-2));
}

.pdf-reader:not(.pdf-reader--fullscreen) .pdf-reader__pages :deep(.pdf-sheet:not(:has(button))) {
  cursor: zoom-in;
}

.pdf-reader--fullscreen {
  --pdf-fullscreen-bar-space: calc(var(--size-tap) + var(--space-4) * 2 + var(--player-edge));
  --pdf-fullscreen-top: max(var(--space-4), env(safe-area-inset-top));
  --pdf-fullscreen-content-height: calc(100dvh - var(--pdf-fullscreen-bar-space) - var(--pdf-fullscreen-top));
  position: fixed;
  inset: 0;
  z-index: var(--layer-reader-fullscreen);
  background: var(--color-background);
  padding: var(--pdf-fullscreen-top) max(var(--space-4), env(safe-area-inset-right)) var(--pdf-fullscreen-bar-space) max(var(--space-4), env(safe-area-inset-left));
  grid-template-rows: minmax(0, 1fr);
  overflow: hidden;
  align-items: center;
}

.pdf-reader--fullscreen-fallback-opening {
  background: transparent;
}

.pdf-reader--fullscreen-preparing > :is(.pdf-book, .pdf-fullscreen-scroll) {
  opacity: 0;
  pointer-events: none;
}

.pdf-reader--fullscreen::backdrop {
  background: var(--color-background);
}

.pdf-reader--fullscreen .pdf-book {
  inline-size: min(100%, calc(var(--pdf-fullscreen-content-height) * var(--pdf-fullscreen-ratio, var(--paper-ratio))));
  justify-self: center;
}

.pdf-reader--fullscreen .pdf-book:has(.pdf-reader__pages--spread) {
  inline-size: min(100%, calc(2 * var(--pdf-fullscreen-content-height) * var(--pdf-fullscreen-ratio, var(--paper-ratio))));
}

.pdf-reader--fullscreen .pdf-book :deep(.pdf-sheet) {
  max-block-size: var(--pdf-fullscreen-content-height);
}

.pdf-fullscreen-scroll {
  block-size: 100%;
  min-block-size: 0;
  position: relative;
  overflow-y: auto;
  overscroll-behavior: contain;
  scroll-snap-type: y mandatory;
  scrollbar-width: none;
}

.pdf-fullscreen-row {
  block-size: 100%;
  scroll-snap-align: start;
  scroll-snap-stop: always;
}

.pdf-fullscreen-row :deep(.pdf-sheet) {
  inline-size: min(100%, calc(var(--pdf-fullscreen-content-height) * var(--pdf-sheet-ratio, var(--paper-ratio))));
  flex: none;
}

.pdf-fullscreen-row--paired :deep(.pdf-sheet) {
  inline-size: min(calc((100% - var(--space-3)) / 2), calc(var(--pdf-fullscreen-content-height) * var(--pdf-sheet-ratio, var(--paper-ratio))));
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
