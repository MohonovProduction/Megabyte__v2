<script setup lang="ts">
import {computed, ref} from 'vue'
import BaseButton from '@/components/atoms/BaseButton.vue'
import ArchiveSection from '@/components/home/ArchiveSection.vue'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'
import EditorialList from '@/components/molecules/EditorialList.vue'
import ContentPagination from '@/components/molecules/ContentPagination.vue'
import {useGridColumns} from '@/composables/useGridColumns'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import NewtoneModel from '@/components/home/NewtoneModel.vue'
import type {HomePaperSnapshot} from '@/composables/useHomePapers'
import type {Paper} from '@/types/content'
import type {ContentPage} from '@/api/content'
import {formatEditorialDate} from '@/utils/editorialContent'
import {paperCatalogPath, paperIssuePath} from '@/utils/paperRoutes'

const props = defineProps<{papers: HomePaperSnapshot}>()
const emit = defineEmits<{retry: []}>()
const latest = computed(() => props.papers.first)
const archive = computed(() => props.papers.archive ?? [])
const archiveHost = ref<HTMLElement>()
const columns = useGridColumns(archiveHost, () => '--newtone-archive-columns')
async function fetchArchive(offset: number, limit: number): Promise<ContentPage<Paper>> {
  const items = archive.value.slice(offset, offset + limit)
  return {items, total:archive.value.length, nextOffset:offset + items.length < archive.value.length ? offset + items.length : null}
}
// A retry can refresh the published list; existing list component still owns
// selection, page transitions and responsive resizing.
</script>

<template>
  <section id="magazine" class="newtone-hero tw:grid tw:gap-heading tw:min-w-0" aria-labelledby="magazine-heading">
    <div class="tw:grid tw:grid-cols-page tw:gap-x-column tw:gap-y-content tw:items-center">
      <div class="tw:col-span-full tw:content:col-span-4 tw:wide:col-start-2 tw:wide:col-span-5 tw:grid tw:gap-content tw:min-w-0">
        <h2 id="magazine-heading" class="newtone-hero__title tw:text-left">NEWTONE</h2>
        <p class="tw:type-body">Вас ждут репортажи и интервью на научно-популярные темы, ответы экспертов на вопросы читателей, рассказы об интересных открытиях, эксклюзивные материалы из закрытых мест, рецензии на популярные книги и фильмы и многое другое.</p>
        <p class="tw:type-body">Печатные издания можно найти на стойках в корпусах Университета ИТМО и библиотеках-партнерах.</p>
      </div>
      <div class="tw:col-span-full tw:content:col-span-4 tw:wide:col-start-7 tw:wide:col-span-5 tw:order-first tw:content:order-none tw:grid tw:justify-items-center tw:wide:justify-items-start tw:min-w-0">
        <NewtoneModel v-if="latest" :key="latest.id" :release="latest"/>
        <div v-else class="newtone-hero__placeholder tw:grid tw:place-items-center" aria-hidden="true">
          <div class="newtone-hero__placeholder-cover" :class="{ 'editorial-shimmer': papers.loading }"/>
        </div>
        <ContentStatus v-if="!latest && !papers.loading" :loading="false" :error="papers.error" :empty="!papers.error"
                       align="center" @load="emit('retry')"/>
      </div>
    </div>
    <BaseButton class="tw:justify-self-center" :to="paperCatalogPath('newton')">Все выпуски</BaseButton>
    <div ref="archiveHost" class="newtone-hero__archive tw:min-w-0">
      <div v-if="papers.loading && !archive.length" class="tw:grid tw:gap-content tw:min-w-0">
        <EditorialList id="newtone-home-archive-list" grid-class="editorial-grid--paper"
                       variant="paper" loading :placeholders="columns"/>
        <ContentPagination pending :page="1" :pages="1" list-id="newtone-home-archive-list" label="Другие выпуски NewTone"/>
      </div>
      <ArchiveSection v-else-if="latest && archive.length" :key="latest.id"
                      id="newtone-home-archive" title="Другие выпуски NewTone"
                      :fetch-page="fetchArchive" :item-key="(item: Paper) => item.id" paper visually-hidden-heading>
        <template #default="{item}">
          <ArchiveCard :title="item.title" :meta="formatEditorialDate(item.date)" :cover="item.cover"
                       :to="paperIssuePath('newton', item.id)" paper align-cover-copy/>
        </template>
      </ArchiveSection>
      <ContentStatus v-else-if="latest && papers.error" :loading="false" error :empty="false"
                     align="center" error-text="Не удалось загрузить другие выпуски." @load="emit('retry')"/>
    </div>
  </section>
</template>

<style scoped>
.newtone-hero__title {
  font: var(--type-section);
  margin: 0;
}
.newtone-hero__placeholder {
  width: min(100%, var(--newtone-model-width));
  aspect-ratio: var(--newtone-model-ratio);
}
.newtone-hero__placeholder-cover {
  width: var(--newtone-fallback-width);
  aspect-ratio: var(--newtone-cover-ratio);
  background: var(--color-cover-placeholder);
}
.newtone-hero__archive {
  --catalog-page-size: var(--newtone-archive-columns);
  --catalog-columns: var(--newtone-archive-columns);
  --archive-columns: var(--newtone-archive-columns);
}
</style>
