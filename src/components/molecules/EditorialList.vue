<script setup lang="ts">
import { nextTick, onBeforeUpdate, onScopeDispose, ref } from 'vue'
import EditorialSkeleton from '@/components/atoms/EditorialSkeleton.vue'

const props = defineProps<{
  id: string
  gridClass: string
  loading: boolean
  placeholders: number
  variant?: 'paper' | 'episode' | 'article' | 'series'
}>()
const frame = ref<HTMLElement>()
const bounds = new WeakMap<Element, { top: number; left: number; width: number; height: number }>()
const exits = new Set<Animation>()

onBeforeUpdate(() => {
  const host = frame.value
  if (!host || props.placeholders || props.loading || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const origin = host.getBoundingClientRect()
  for (const item of host.querySelectorAll(':scope > .editorial-grid > .editorial-skeleton')) {
    const rect = item.getBoundingClientRect()
    if (!rect.width || !rect.height || rect.bottom < 0 || rect.top > window.innerHeight) continue
    bounds.set(item, { top: rect.top - origin.top, left: rect.left - origin.left, width: rect.width, height: rect.height })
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
    const timing = styles.getPropertyValue('--motion-feedback').trim()
    const value = Number.parseFloat(timing)
    const duration = timing.endsWith('ms') ? value : value * 1000
    if (!duration || typeof element.animate !== 'function') return done()
    const animation = element.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration, easing: styles.getPropertyValue('--motion-easing').trim() || 'ease-out', fill: 'forwards',
    })
    exits.add(animation)
    const finish = () => { exits.delete(animation); done() }
    void animation.finished.then(finish, finish)
  })
}

onScopeDispose(() => { for (const animation of exits) animation.cancel() })
</script>

<template>
  <div ref="frame" class="editorial-list-frame">
    <TransitionGroup :id="id" tag="div" name="editorial-list" @leave="finishLeave" class="editorial-grid" :class="gridClass" :aria-busy="loading">
      <slot />
      <EditorialSkeleton v-for="index in placeholders" :key="`skeleton-${index}`" :variant="variant" :aligned-paper="variant === 'paper'" />
    </TransitionGroup>
  </div>
</template>
