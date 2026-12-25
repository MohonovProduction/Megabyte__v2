<script setup lang="ts">
import BaseButton from '@/components/atoms/BaseButton.vue'
import { onMounted, onScopeDispose, ref } from 'vue'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'

const props = defineProps<{ pdf: PDFDocumentProxy; page: number; cover?: string; initialRatio?: number }>()
const sheet = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const actualRatio = ref<number>()
const ready = ref(false)
const failed = ref(false)
let render: RenderTask | undefined
let generation = 0
let visible = false
let renderedWidth = 0

async function draw(force = false) {
  const target = canvas.value
  if (!target || (!force && failed.value)) return
  const width = Math.min(2200, Math.ceil(target.clientWidth * Math.max(2, window.devicePixelRatio || 1)))
  if (!visible || !width || (!force && renderedWidth === width)) return
  const request = ++generation
  render?.cancel()
  renderedWidth = width
  ready.value = false
  failed.value = false
  try {
    const page = await props.pdf.getPage(props.page)
    if (request !== generation || !sheet.value) return
    const base = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({ scale: width / base.width })
    actualRatio.value = base.width / base.height
    target.width = Math.ceil(viewport.width)
    target.height = Math.ceil(viewport.height)
    render = page.render({ canvas: target, viewport })
    await render.promise
    if (request === generation) ready.value = true
  } catch {
    if (request === generation) failed.value = true
  }
}

const intersectionObserver = new IntersectionObserver(([entry]) => {
  visible = Boolean(entry?.isIntersecting)
  if (visible) {
    void draw()
  } else {
    generation++
    render?.cancel()
    renderedWidth = 0
    ready.value = false
    if (canvas.value) canvas.value.width = canvas.value.height = 0
  }
}, { rootMargin: '100% 0px' })

const resizeObserver = new ResizeObserver(() => void draw())
onMounted(() => {
  if (!sheet.value) return
  intersectionObserver.observe(sheet.value)
  resizeObserver.observe(sheet.value)
})
onScopeDispose(() => {
  generation++
  intersectionObserver.disconnect()
  resizeObserver.disconnect()
  render?.cancel()
  if (canvas.value) canvas.value.width = canvas.value.height = 0
})
</script>

<template>
  <div ref="sheet" class="pdf-sheet" :style="{ aspectRatio: actualRatio ?? initialRatio }" :class="{ 'editorial-shimmer': !ready && !failed && !cover }"
      :aria-busy="!ready && !failed">
    <Transition name="pdf-cover">
      <img v-if="cover && !ready" class="pdf-sheet__cover" :src="cover" alt="Обложка выпуска"/>
    </Transition>
    <canvas ref="canvas" width="0" height="0" :style="{ visibility: ready ? 'visible' : 'hidden' }" role="img"
      :aria-label="'Страница ' + page"/>
    <div v-if="failed" class="pdf-sheet__error">
      <p role="alert">Не удалось показать страницу {{ page }}.</p>
      <BaseButton type="button" @click="draw(true)">Повторить загрузку страницы {{ page }}</BaseButton>
    </div>
  </div>
</template>
