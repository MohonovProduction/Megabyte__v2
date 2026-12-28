<script setup lang="ts">
import BaseButton from '@/components/atoms/BaseButton.vue'
import {computed, onMounted, onScopeDispose, ref, watch} from 'vue'
import type {PDFDocumentProxy, RenderTask} from 'pdfjs-dist'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import {paperCover} from '@/utils/responsiveImage'

const props = defineProps<{
  pdf: PDFDocumentProxy;
  page: number;
  cover?: string;
  initialRatio?: number;
  coverRetry?: boolean
}>()
const emit = defineEmits<{ coverFallback: []; coverError: [] }>()
const coverFailed = ref(false)
const retry = ref(false)
const coverPreview = computed(() => props.cover && !props.coverRetry && !retry.value
    ? paperCover(props.cover, 'reader') : undefined)
watch(() => props.cover, () => {
  coverFailed.value = false;
  retry.value = false
})

function fallBackCover() {
  retry.value = true;
  emit('coverFallback')
}

function failCover() {
  coverFailed.value = true;
  emit('coverError')
}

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
    const base = page.getViewport({scale: 1})
    const viewport = page.getViewport({scale: width / base.width})
    actualRatio.value = base.width / base.height
    target.width = Math.ceil(viewport.width)
    target.height = Math.ceil(viewport.height)
    render = page.render({canvas: target, viewport})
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
}, {rootMargin: '100% 0px'})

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
  <div ref="sheet" class="pdf-sheet" :style="{ aspectRatio: actualRatio ?? initialRatio, '--pdf-sheet-ratio': actualRatio ?? initialRatio }" :class="{ 'editorial-shimmer': !ready && !failed && (!cover || coverFailed) }"
       :aria-busy="!ready && !failed">
    <Transition name="pdf-cover">
      <DecodedImage v-if="cover && !coverFailed && !ready" class="pdf-sheet__cover" :src="coverPreview?.src ?? cover"
                    :srcset="coverPreview?.srcset" :sizes="coverPreview?.sizes" :fallback-src="coverPreview ? cover : undefined"
                    alt="Обложка выпуска" @fallback="fallBackCover" @error="failCover"/>
    </Transition>
    <canvas ref="canvas" width="0" height="0" :style="{ visibility: ready ? 'visible' : 'hidden' }" role="img"
            :aria-label="'Страница ' + page"/>
    <div v-if="failed" class="pdf-sheet__error">
      <p role="alert">Не удалось показать страницу {{ page }}.</p>
      <BaseButton type="button" @click="draw(true)">Повторить загрузку страницы {{ page }}</BaseButton>
    </div>
  </div>
</template>
