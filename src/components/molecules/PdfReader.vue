<script setup lang="ts">
import BaseButton from '@/components/atoms/BaseButton.vue'
import { onMounted, onScopeDispose, ref, shallowRef } from 'vue'
import { getDocument, GlobalWorkerOptions, type PDFDocumentLoadingTask, type PDFDocumentProxy } from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import PdfSheet from '@/components/atoms/PdfSheet.vue'

GlobalWorkerOptions.workerSrc = worker
const props = defineProps<{ url: string; cover?: string }>()
const emit = defineEmits<{ coverLoad: [event: Event] }>()
const pdf = shallowRef<PDFDocumentProxy>()
const status = ref<'loading' | 'ready' | 'error'>('loading')
const initialRatio = ref<number>()
const coverFailed = ref(false)
let loadingTask: PDFDocumentLoadingTask | undefined

function disposeTask() {
  const task = loadingTask
  loadingTask = undefined
  if (task) void task.destroy().catch(() => undefined)
}

async function load() {
  disposeTask()
  status.value = 'loading'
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

onMounted(load)
onScopeDispose(disposeTask)
</script>

<template>
  <template v-if="pdf && status === 'ready'">
    <PdfSheet v-for="page in pdf.numPages" :key="page" :pdf="pdf" :page="page" :initial-ratio="initialRatio"
      :cover="page === 1 && !coverFailed ? cover : undefined"/>
  </template>
  <template v-else>
    <div v-if="(cover && !coverFailed) || status === 'loading'" class="pdf-sheet pdf-sheet--preview"
      :class="{ 'editorial-shimmer': !cover || coverFailed }">
      <img v-if="cover && !coverFailed" :src="cover" alt="Обложка выпуска" fetchpriority="high"
        @load="emit('coverLoad', $event)" @error="coverFailed = true"/>
    </div>
    <p v-if="status === 'loading'" class="sr-only" role="status">Загружаем страницы выпуска</p>
    <div v-else class="pdf-reader__error">
      <p role="alert">Не удалось показать выпуск.</p>
      <BaseButton type="button" @click="load">Попробовать ещё раз</BaseButton>
      <a class="reader-link" :href="url">Открыть PDF</a>
    </div>
  </template>
</template>
