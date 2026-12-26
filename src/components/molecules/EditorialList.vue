<script setup lang="ts">
import {computed, nextTick, onBeforeUpdate, onScopeDispose, ref, watch} from 'vue'
import {animateHeight, milliseconds} from '@/utils/motion'
import {usePaginatedSwipe, type SwipePagination} from '@/composables/usePaginatedSwipe'
import EditorialSkeleton from '@/components/atoms/EditorialSkeleton.vue'

const props = defineProps<{
  id: string
  gridClass: string
  loading: boolean
  placeholders: number
  pagination?: SwipePagination
  variant?: 'paper' | 'episode' | 'article' | 'series'
}>()
const columnClass = computed(() => {
  const names = props.gridClass.split(/\s+/)
  if (names.includes('editorial-grid--articles')) return 'tw:grid-cols-articles'
  if (names.includes('editorial-grid--catalog')) return 'tw:grid-cols-catalog'
  return 'tw:grid-cols-archive'
})
const emit = defineEmits<{ pageChange: [page: number] }>()
const frame = ref<HTMLElement>()
const pageTransition = ref(false)
let snapshot: HTMLElement | undefined
let pageAnimations: Animation[] = []
let animationGeneration = 0
const swipe = usePaginatedSwipe(() => props.pagination, () => props.loading || pageTransition.value,
    page => emit('pageChange', page))
const {offset, dragging} = swipe

function clearPageAnimation() {
  animationGeneration++
  for (const animation of pageAnimations) animation.cancel()
  pageAnimations = []
  snapshot?.remove()
  snapshot = undefined
  pageTransition.value = false
}

watch(() => props.pagination?.page, (page, oldPage) => {
  if (page == null || oldPage == null || page === oldPage) return
  const direction = page > oldPage ? 1 : -1
  clearPageAnimation()
  const host = frame.value
  const grid = host?.querySelector<HTMLElement>(':scope > .editorial-grid')
  if (!host || !grid || !grid.animate
      || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const style = getComputedStyle(grid)
  const ms = milliseconds(style.getPropertyValue('--motion-pagination'))
  const easing = style.getPropertyValue('--motion-pagination-easing').trim() || 'ease-out'
  const previousOffset = Number.parseFloat(style.translate) || 0
  if (!ms) return
  const distance = host.clientWidth
  if (!distance) return
  const height = host.getBoundingClientRect().height
  const old = grid.cloneNode(true) as HTMLElement
  old.inert = true
  old.setAttribute('aria-hidden', 'true')
  old.removeAttribute('id')
  for (const child of old.querySelectorAll('[id]')) child.removeAttribute('id')
  old.classList.add('editorial-page-snapshot')
  old.style.removeProperty('--page-swipe-offset')
  host.append(old)
  snapshot = old
  pageTransition.value = true
  const generation = animationGeneration
  void nextTick(() => {
    if (generation !== animationGeneration || !host.isConnected || snapshot !== old) return
    animateHeight(host, height, '--motion-list')
    const timing = {duration: ms, easing, fill: 'both'} as const
    pageAnimations = [
      old.animate([{transform: `translateX(${previousOffset}px)`}, {transform: `translateX(${-direction * distance}px)`}], timing),
      grid.animate([{transform: `translateX(${previousOffset + direction * distance}px)`}, {transform: 'translateX(0)'}], timing),
    ]
    const start = document.timeline.currentTime
    if (start != null) for (const animation of pageAnimations) animation.startTime = start
    void Promise.allSettled(pageAnimations.map(animation => animation.finished)).then(() => {
      if (generation === animationGeneration) clearPageAnimation()
    })
  })
})

function preventNativeDrag(event: DragEvent) {
  if ((props.pagination?.pages ?? 0) > 1) event.preventDefault()
}

const bounds = new WeakMap<Element, { top: number; left: number; width: number; height: number }>()
const exits = new Set<Animation>()

onBeforeUpdate(() => {
  const host = frame.value
  if (!host || pageTransition.value || dragging.value || props.loading || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const origin = host.getBoundingClientRect()
  if (origin.height && !props.placeholders) {
    void nextTick(() => {
      if (!pageTransition.value && !dragging.value) animateHeight(host, origin.height, '--motion-list')
    })
  }
  for (const item of host.querySelectorAll(':scope > .editorial-grid > .editorial-skeleton')) {
    const rect = item.getBoundingClientRect()
    if (!rect.width || !rect.height || rect.bottom < 0 || rect.top > window.innerHeight) continue
    bounds.set(item, {
      top: rect.top - origin.top,
      left: rect.left - origin.left,
      width: rect.width,
      height: rect.height
    })
  }
})

function finishLeave(element: Element, done: () => void) {
  const rect = bounds.get(element)
  bounds.delete(element)
  if (!rect || !(element instanceof HTMLElement)) return done()
  Object.assign(element.style, {
    position: 'absolute', top: `${rect.top}px`, left: `${rect.left}px`,
    width: `${rect.width}px`, height: `${rect.height}px`, pointerEvents: 'none', zIndex: '1',
  })
  void nextTick(() => {
    if (!element.isConnected || !frame.value?.querySelector(':scope > .editorial-grid > :not(.editorial-skeleton)')) return done()
    const styles = getComputedStyle(element)
    const duration = milliseconds(styles.getPropertyValue('--motion-feedback'))
    if (!duration || typeof element.animate !== 'function') return done()
    const animation = element.animate([{opacity: 1}, {opacity: 0}], {
      duration, easing: styles.getPropertyValue('--motion-easing').trim() || 'ease-out', fill: 'forwards',
    })
    exits.add(animation)
    const finish = () => {
      exits.delete(animation);
      done()
    }
    void animation.finished.then(finish, finish)
  })
}

onScopeDispose(() => {
  clearPageAnimation()
  for (const animation of exits) animation.cancel()
})
</script>

<template>
  <div ref="frame" class="editorial-list-frame tw:relative tw:min-w-0 tw:overflow-clip"
       :class="{ 'editorial-list-frame--swipe': pagination && pagination.pages > 1, 'editorial-list-frame--dragging': dragging, 'editorial-list-frame--changing': pageTransition }"
       @pointerdown="swipe.pointerDown" @wheel="swipe.wheel" @dragstart="preventNativeDrag" @click.capture="swipe.suppressClick">
    <TransitionGroup :id="id" tag="div" name="editorial-list" :css="!pageTransition" @leave="finishLeave"
                     class="editorial-grid tw:grid tw:gap-y-8 tw:gap-x-column tw:items-start" :class="[gridClass, columnClass]" :style="pagination ? { '--page-swipe-offset': `${offset}px` } : undefined" :aria-busy="loading">
      <slot/>
      <EditorialSkeleton v-for="index in placeholders" :key="`skeleton-${index}`" :variant="variant" :aligned-paper="variant === 'paper'"/>
    </TransitionGroup>
  </div>
</template>

<style scoped>
@media (prefers-reduced-motion: reduce) {
  .editorial-list-frame--swipe :deep(.editorial-list-enter-active) {
    transition: none;
  }

  .editorial-list-frame--swipe :deep(.editorial-list-enter-from) {
    opacity: 1;
  }
}
</style>
