<script setup lang="ts">
import { ref, watch, toRef, defineAsyncComponent } from 'vue'
import { useRouteResource } from '@/composables/useRouteResource'
import { fetchIssue } from '@/api/content'
import { formatEditorialDate } from '@/utils/editorialContent'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import PdfDownloadButton from '@/components/molecules/PdfDownloadButton.vue'
import EditorialSkeleton from '@/components/atoms/EditorialSkeleton.vue'
const PdfReader = defineAsyncComponent(() => import('@/components/molecules/PdfReader.vue'))
const readerMounted = ref(false)
const props = defineProps<{ id: string }>()
const { data, status, load } = useRouteResource(toRef(props, 'id'), fetchIssue)
watch(() => props.id, () => { readerMounted.value = false })
</script>
<template>
  <div class="reader-page" :aria-busy="status === 'loading'">
    <RouterLink class="reader-link" :to="{ name: 'newspapers', query: { type: data?.type } }">К архиву</RouterLink>
    <template v-if="data">
      <header class="reader-heading"><h1>{{ data.title }}</h1>
        <time v-if="data.date" :datetime="data.date">{{ formatEditorialDate(data.date) }}</time>
      </header>
      <div class="issue">
        <PdfDownloadButton v-if="data.pdf" :key="'download-' + id" :url="data.pdf" :issue-id="id"/>
        <img v-if="data.cover && !readerMounted" :src="data.cover" :alt="data.title" fetchpriority="high"/>
        <PdfReader @vue:mounted="readerMounted = true" v-if="data.pdf" :key="id" :url="data.pdf" :cover="data.cover"/>
        <p v-else role="alert">Файл выпуска недоступен.</p>
      </div>
    </template>
    <EditorialSkeleton v-else-if="status === 'loading'" variant="paper"/>
    <h1 v-else-if="status === 'missing'">Выпуск не найден</h1>
    <ContentStatus v-else :loading="false" error :empty="false" @load="load"/>
  </div>
</template>
