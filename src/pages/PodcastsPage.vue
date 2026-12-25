<script setup lang="ts">
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import {computed, onMounted, onScopeDispose, ref} from 'vue'
import {storeToRefs} from 'pinia'
import PodcastReleases from '@/components/home/PodcastReleases.vue'
import SeriesCard from '@/components/molecules/SeriesCard.vue'
import EditorialList from '@/components/molecules/EditorialList.vue'
import {useGridColumns} from '@/composables/useGridColumns'
import {usePodcastSeriesCatalog} from '@/stores/podcastSeriesCatalog'

const catalog = usePodcastSeriesCatalog()
const {items, nextOffset, loading, error} = storeToRefs(catalog)
const section = ref<HTMLElement>()
const tail = ref<HTMLElement>()
const columns = useGridColumns(section, () => '--podcast-columns')
const initialized = computed(() => items.value.length > 0 || nextOffset.value !== 0 || loading.value || error.value)
const controlFocused = ref(false)
let keyboardNavigation = false
let observer: IntersectionObserver | undefined

function loadVisible() {
  if (loading.value || error.value || nextOffset.value === null) return
  if (nextOffset.value !== 0 && (keyboardNavigation || controlFocused.value)) return
  void catalog.loadMore()
}

function setKeyboardNavigation(event: KeyboardEvent) {
  if (event.key === 'Tab') keyboardNavigation = true
}

function enablePointerLoading() {
  if (!keyboardNavigation || !tail.value) return
  keyboardNavigation = false
  observer?.unobserve(tail.value)
  observer?.observe(tail.value)
}

onMounted(() => {
  if (!tail.value || !('IntersectionObserver' in window)) return
  observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) loadVisible()
  }, {rootMargin: '160px 0px'})
  observer.observe(tail.value)
  document.addEventListener('keydown', setKeyboardNavigation, true)
  window.addEventListener('wheel', enablePointerLoading, {passive: true})
  window.addEventListener('touchstart', enablePointerLoading, {passive: true})
})

onScopeDispose(() => {
  observer?.disconnect()
  document.removeEventListener('keydown', setKeyboardNavigation, true)
  window.removeEventListener('wheel', enablePointerLoading)
  window.removeEventListener('touchstart', enablePointerLoading)
})
</script>

<template>
  <div class="editorial-home editorial-home--front">
    <section class="editorial-section" aria-labelledby="podcasts-chart-heading">
      <h1 class="editorial-section__heading">Подкасты</h1>
      <AnchorHeading id="podcasts-chart-heading" class="editorial-subsection__heading">Свежие выпуски</AnchorHeading>
      <PodcastReleases catalog/>
    </section>
    <section id="series" ref="section" class="editorial-section podcast-series-anchor"
             aria-labelledby="podcast-series-heading" tabindex="-1">
      <AnchorHeading id="podcast-series-heading" class="editorial-section__heading">Все подкасты</AnchorHeading>
      <EditorialList v-if="initialized" id="catalog-list" grid-class="series-grid series-grid--catalog"
                     variant="series" :loading="loading" :placeholders="loading && !items.length ? columns : 0">
        <SeriesCard v-for="item in items" :key="item.id" :item="item"/>
      </EditorialList>
      <div ref="tail" class="podcast-series-tail">
        <ContentStatus :loading="loading" :error="error" :empty="!items.length && nextOffset === null"
                       :more="nextOffset !== null" :keep-action="controlFocused" visible-loading align="center"
                       error-text="Не удалось загрузить серии." empty-text="Серий пока нет."
                       :more-label="nextOffset === 0 ? 'Показать серии' : 'Загрузить ещё'"
                       :list-id="initialized ? 'catalog-list' : undefined" @action-focus="controlFocused = $event" @load="catalog.loadMore()"/>
      </div>
    </section>
  </div>
</template>

<style scoped>
.editorial-subsection__heading {
  justify-self: center;
  text-align: center;
}

.podcast-series-tail { min-block-size: var(--space-1); }
</style>
