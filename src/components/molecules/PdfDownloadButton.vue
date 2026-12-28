<script setup lang="ts">
import BaseButton from '@/components/atoms/BaseButton.vue'
import {onScopeDispose, ref, watch} from 'vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import ControlContent from '@/components/atoms/ControlContent.vue'
import {saveIssuePdf} from '@/utils/pdfDownload'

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
  <div class="pdf-download tw:grid tw:justify-items-start tw:gap-2">
    <BaseButton class="pdf-download__button" type="button"
                :busy="loading" :content-resize-key="loading" :aria-label="loading ? 'Подготовка PDF…' : 'Скачать PDF'" @click="download">
      <ControlContent :state="loading">
        <AppIcon name="download"/>
        {{ loading ? 'Подготовка PDF…' : 'Скачать PDF' }}
      </ControlContent>
    </BaseButton>
    <p v-if="failed" class="pdf-download__error editorial-meta tw:m-0" role="alert">Не удалось скачать PDF. Попробуйте
      ещё раз.</p>
    <span class="sr-only" role="status">{{ loading ? 'Готовим файл к скачиванию' : '' }}</span>
  </div>
</template>
