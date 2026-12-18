<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import EditorialSkeleton from '@/components/atoms/EditorialSkeleton.vue'

defineProps<{
  id: string
  gridClass: string
  loading: boolean
  placeholders: number
  variant?: 'paper' | 'episode' | 'article' | 'series'
}>()

const frame = ref<HTMLElement>()
let observer: ResizeObserver | undefined
let animation: Animation | undefined
let settledHeight = 0

onMounted(() => {
  const outer = frame.value
  const grid = outer?.firstElementChild
  if (!outer || !(grid instanceof HTMLElement)) return

  settledHeight = grid.offsetHeight
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  observer = new ResizeObserver(() => {
    const height = grid.offsetHeight
    if (height === settledHeight) return

    const from = animation ? outer.getBoundingClientRect().height : settledHeight
    settledHeight = height
    animation?.cancel()
    if (reducedMotion.matches || Math.abs(from - height) < 1) return
    const styles = getComputedStyle(outer)
    const duration = Number.parseFloat(styles.getPropertyValue('--motion-list'))
    const easing = styles.getPropertyValue('--motion-easing').trim()
    animation = outer.animate({ height: [`${from}px`, `${height}px`] }, { duration, easing })
    animation.onfinish = () => { animation = undefined }
  })
  observer.observe(grid)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  animation?.cancel()
})
</script>

<template>
  <div ref="frame" class="editorial-list-frame">
    <TransitionGroup :id="id" tag="div" name="editorial-list" class="editorial-grid" :class="gridClass" :aria-busy="loading">
      <slot />
      <EditorialSkeleton v-for="index in placeholders" :key="`skeleton-${index}`" :variant="variant" />
    </TransitionGroup>
  </div>
</template>
