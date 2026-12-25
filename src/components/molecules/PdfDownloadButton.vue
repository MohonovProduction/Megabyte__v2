<script setup lang="ts">
import BaseButton from '@/components/atoms/BaseButton.vue'
import { onScopeDispose, ref, watch } from 'vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import { saveIssuePdf } from '@/utils/pdfDownload'

const props = defineProps<{ url: string; issueId: string }>()
const loading = ref(false)
const failed = ref(false)
let request: AbortController | undefined

function cancel() {
  request?.abort()
  request = undefined
}
watch(() => props.url, () => {
  cancel()
  loading.value = false
  failed.value = false
})
onScopeDispose(cancel)

async function download() {
  if (request) return
  const controller = new AbortController()
  request = controller
  loading.value = true
  failed.value = false
  try {
    await saveIssuePdf(props.url, props.issueId, controller.signal)
  } catch {
    if (request === controller) failed.value = true
  } finally {
    if (request === controller) {
      request = undefined
      loading.value = false
    }
  }
}
</script>

<template>
  <div class="pdf-download">
    <BaseButton class="pdf-download__button" type="button"
      :busy="loading" @click="download">
      <AppIcon name="download"/>
      {{ loading ? 'Подготовка PDF…' : 'Скачать PDF' }}
    </BaseButton>
    <p v-if="failed" class="pdf-download__error" role="alert">Не удалось скачать PDF. Попробуйте ещё раз.</p>
    <span class="sr-only" role="status">{{ loading ? 'Готовим файл к скачиванию' : '' }}</span>
  </div>
</template>

<style scoped>
.pdf-download { display: grid; justify-items: start; gap: var(--space-2); }
.pdf-download__button { gap: var(--space-2); }
.pdf-download__error { margin: 0; color: var(--color-muted); font: var(--type-meta); }
</style>
