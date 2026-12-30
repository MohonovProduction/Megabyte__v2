<script setup lang="ts">
import {computed, nextTick, onMounted, onScopeDispose, ref, watch} from 'vue'
import {RouterLink} from 'vue-router'
import AppIcon from '@/components/atoms/AppIcon.vue'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import {paperCover} from '@/utils/responsiveImage'
import {paperIssuePath} from '@/utils/paperRoutes'
import {webUrl} from '@/utils/editorialContent'
import type {Paper} from '@/types/content'
import type {NewtoneScene} from '@/three/newtoneScene'

const props = defineProps<{release: Paper}>()
const host = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const state = ref<'waiting' | 'loading' | 'ready' | 'fallback'>('waiting')
const cover = computed(() => webUrl(props.release.cover))
const preview = computed(() => cover.value ? paperCover(cover.value, 'hero') : undefined)
const coverFailed = ref(false)
let visible = false
let inViewport = false
let animationObserver: IntersectionObserver | undefined
let observer: IntersectionObserver | undefined
let resizeObserver: ResizeObserver | undefined
let controller: AbortController | undefined
let scene: NewtoneScene | undefined
let disposed = false
let pointer: {id: number; x: number; y: number; startX: number; startY: number; touch: boolean; dragging: boolean; time: number; vx: number; vy: number} | undefined
let suppressClick = false

function cleanScene() {
  controller?.abort()
  controller = undefined
  scene?.dispose()
  scene = undefined
}

async function load() {
  if (!visible || disposed || state.value !== 'waiting' || !canvas.value) return
  const url = cover.value
  if (!url) { state.value = 'fallback'; return }
  // Unsupported browsers must not download the model or the original cover.
  state.value = 'loading'
  const request = new AbortController()
  controller = request
  const target = canvas.value
  try {
    const {createNewtoneScene} = await import('@/three/newtoneScene')
    if (request.signal.aborted) return
    const next = await createNewtoneScene(target, url, request.signal)
    if (request.signal.aborted || disposed) { next.dispose(); return }
    scene = next
    syncActive()
    state.value = 'ready'
  } catch {
    if (!request.signal.aborted) state.value = 'fallback'
  }
}

function lostContext(event: Event) {
  event.preventDefault()
  if (state.value === 'ready') {
    state.value = 'fallback'
    cleanScene()
  }
}
function resize() { if (visible && !document.hidden) scene?.resize() }
function syncActive() {
  scene?.setActive(inViewport && !document.hidden)
  resize()
}
function focusModel(event: FocusEvent) {
  if ((event.currentTarget as HTMLElement).matches(':focus-visible')) scene?.pauseHint()
}
function pointerDown(event: PointerEvent) {
  if (!event.isPrimary) { pointer = undefined; scene?.release(0, 0); suppressClick = true; return }
  suppressClick = false
  if (!scene || event.button !== 0) return
  scene.beginInteraction()
  pointer = {id:event.pointerId, x:event.clientX, y:event.clientY, startX:event.clientX,
    startY:event.clientY, touch:event.pointerType === 'touch', dragging:false, time:event.timeStamp, vx:0, vy:0}
}
function pointerMove(event: PointerEvent) {
  const p = pointer
  if (!p || p.id !== event.pointerId || !scene) return
  const dx = event.clientX - p.startX, dy = event.clientY - p.startY
  if (!p.dragging) {
    if (Math.hypot(dx, dy) < 6) return
    if (p.touch && Math.abs(dy) > Math.abs(dx)) { pointer = undefined; scene.release(0, 0); suppressClick = true; return }
    p.dragging = true
    suppressClick = true
    const target = event.currentTarget as HTMLElement
    if (target.hasPointerCapture?.(event.pointerId) === false && event.isTrusted) target.setPointerCapture(event.pointerId)
  }
  const width = Math.max(1, host.value?.clientWidth ?? 1)
  const turnX = (event.clientX - p.x) / width * Math.PI * 2
  const turnY = p.touch ? 0 : (event.clientY - p.y) / width * Math.PI
  const elapsed = Math.max(8, event.timeStamp - p.time) / 1000
  p.vx = p.vx * .35 + turnX / elapsed * .65
  p.vy = p.vy * .35 + turnY / elapsed * .65
  scene.rotate(turnX, turnY)
  p.x = event.clientX; p.y = event.clientY; p.time = event.timeStamp
}
function pointerEnd(event: PointerEvent) {
  // Native touch initially captures on the canvas. Moving capture to the
  // link bubbles a lostpointercapture from that child, not from our owner.
  if (event.type === 'lostpointercapture' && event.target !== event.currentTarget) return
  if (pointer?.id !== event.pointerId) return
  const p = pointer
  if (event.type === 'pointercancel') suppressClick = true
  if (event.type === 'pointerup' && p.dragging && event.timeStamp - p.time < 100) scene?.release(p.vx, p.vy)
  else scene?.release(0, 0)
  pointer = undefined
}
function pointerLeave(event: PointerEvent) {
  // Before drag capture, a mouse can leave the link without pointerup here.
  if (pointer?.id === event.pointerId && !pointer.dragging) pointerEnd(event)
}
function click(event: MouseEvent) {
  if (suppressClick && event.detail !== 0) { event.preventDefault(); event.stopPropagation() }
  suppressClick = false
}
function key(event: KeyboardEvent) {
  if (!scene) return
  const step = Math.PI / 12
  const turns: Record<string, [number, number]> = {ArrowLeft:[-step, 0], ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}
  if (event.key === 'Home') { event.preventDefault(); scene.reset() }
  else if (turns[event.key]) { event.preventDefault(); scene.rotate(...turns[event.key]) }
}

watch(cover, async () => {
  cleanScene()
  coverFailed.value = false
  state.value = 'waiting'
  await nextTick()
  void load()
})
onMounted(() => {
  if (!host.value) return
  if (typeof IntersectionObserver === 'undefined') { visible = true; void load() }
  else {
    observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) { void load(); resize() }
    }, {rootMargin:'160px'})
    observer.observe(host.value)
    // Preload at 160px, but never run the idle/inertia frame loop offscreen.
    animationObserver = new IntersectionObserver(([entry]) => {
      inViewport = entry.isIntersecting && entry.intersectionRatio > 0
      syncActive()
    })
    animationObserver.observe(host.value)
  }
  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(host.value)
  document.addEventListener('visibilitychange', syncActive)
})
onScopeDispose(() => {
  disposed = true
  observer?.disconnect()
  animationObserver?.disconnect()
  resizeObserver?.disconnect()
  document.removeEventListener('visibilitychange', syncActive)
  cleanScene()
})
</script>

<template>
  <div ref="host" class="newtone-model tw:relative tw:w-full tw:min-w-0" :data-model-state="state">
    <RouterLink class="newtone-model__interaction tw:absolute tw:inset-0 tw:grid tw:place-items-center"
                :to="paperIssuePath('newton', release.id)" :aria-label="`Читать выпуск — ${release.title}`"
                :aria-description="state === 'ready' ? 'Перетаскивайте для вращения или используйте стрелки; Home возвращает исходный ракурс.' : undefined"
                draggable="false" @pointerdown="pointerDown" @pointermove="pointerMove" @pointerup="pointerEnd"
                @pointercancel="pointerEnd" @pointerleave="pointerLeave" @lostpointercapture="pointerEnd" @click.capture="click" @focus="focusModel" @keydown="key" @dragstart.prevent>
      <div v-if="state !== 'ready'" class="newtone-model__fallback tw:grid tw:place-items-center">
        <DecodedImage v-if="cover && !coverFailed" :src="preview?.src ?? cover" :srcset="preview?.srcset"
                      :sizes="preview?.sizes" :fallback-src="preview ? cover : undefined"
                      class="tw:w-full tw:h-full tw:object-contain" alt="" loading="lazy" @error="coverFailed = true"/>
        <AppIcon v-else name="newspaper" size="xl"/>
      </div>
      <canvas :key="cover" ref="canvas" class="tw:absolute tw:inset-0 tw:w-full tw:h-full" :class="state === 'ready' ? 'tw:visible' : 'tw:invisible'"
              aria-hidden="true" @webglcontextlost="lostContext"/>
    </RouterLink>
  </div>
</template>

<style scoped>
.newtone-model {
  aspect-ratio: var(--cover-square);
  max-width: var(--newtone-model-width);
  justify-self: center;
}
.newtone-model__interaction {
  touch-action: pan-y pinch-zoom;
}
.newtone-model__interaction:focus-visible {
  outline: var(--focus-width) solid var(--focus-color);
  outline-offset: var(--space-1);
  border-radius: var(--radius-card);
}
.newtone-model[data-model-state="ready"] .newtone-model__interaction {
  cursor: grab;
}
.newtone-model[data-model-state="ready"] .newtone-model__interaction:active {
  cursor: grabbing;
}
.newtone-model__fallback {
  width: var(--newtone-fallback-width);
  aspect-ratio: var(--newtone-cover-ratio);
  background: var(--color-cover-placeholder);
  box-shadow: var(--shadow-paper);
}
</style>
