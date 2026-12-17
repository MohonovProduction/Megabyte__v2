<script setup lang="ts">
import { shallowRef, ref, onScopeDispose } from 'vue'
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import PdfSheet from '@/components/atoms/PdfSheet.vue'

GlobalWorkerOptions.workerSrc = worker
const props = defineProps<{ url: string; cover?: string }>()
const pdf = shallowRef<PDFDocumentProxy>()
const failed = ref(false)
const task = getDocument({ url: props.url })
task.promise.then(doc => { pdf.value = doc }).catch(() => { failed.value = true })
onScopeDispose(() => { void task.destroy() })
</script>
<template>
  <template v-if="pdf && !failed">
    <PdfSheet v-for="page in pdf.numPages" :key="page" :pdf="pdf" :page="page"
      :cover="page === 1 ? cover : undefined" @error="failed = true"/>
  </template>
  <p v-else-if="failed" role="alert">Не удалось показать выпуск. <a class="reader-link" :href="url">Открыть PDF</a></p>
  <img v-else-if="cover" :src="cover" alt="" aria-busy="true"/>
  <div v-else class="pdf-sheet editorial-shimmer" aria-busy="true"/>
</template>
