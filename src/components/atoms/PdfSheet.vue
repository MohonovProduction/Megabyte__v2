<script setup lang="ts">
import { onMounted, onScopeDispose, ref } from 'vue'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
const props = defineProps<{ pdf: PDFDocumentProxy; page: number; cover?: string }>()
const emit = defineEmits<{error: []}>()
const sheet = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const ready = ref(false)
let render: RenderTask | undefined
let generation = 0

async function draw(visible: boolean) {
  const request = ++generation
  render?.cancel()
  const target = canvas.value
  if (!target) return
  ready.value = false
  if (!visible) {
    target.width = target.height = 0
    return
  }
  try {
    const page = await props.pdf.getPage(props.page)
    if (request !== generation) return
    const base = page.getViewport({ scale: 1 })
    const width = Math.min(2200, Math.ceil(target.clientWidth * Math.max(2, devicePixelRatio)))
    const viewport = page.getViewport({ scale: width / base.width })
    sheet.value!.style.aspectRatio = String(viewport.width / viewport.height)
    target.width = viewport.width
    target.height = viewport.height
    render = page.render({ canvas: target, viewport })
    await render.promise
    if (request === generation) ready.value = true
  } catch {
    if (request === generation) emit('error')
  }
}

const observer = new IntersectionObserver(entries => {
  for (const entry of entries) void draw(entry.isIntersecting)
}, { rootMargin: '100% 0px' })
onMounted(() => observer.observe(sheet.value!))
onScopeDispose(() => {
  generation++
  observer.disconnect()
  render?.cancel()
})
</script>
<template>
  <div ref="sheet" class="pdf-sheet" :class="{ 'editorial-shimmer': !ready }" :aria-busy="!ready">
    <img v-if="cover && !ready" :src="cover" alt=""/>
    <canvas ref="canvas" :style="{ opacity: ready ? 1 : 0 }" role="img" :aria-label="'Страница ' + page"/>
  </div>
</template>
