<script setup lang="ts">
import {onMounted, onUnmounted, ref, useId} from 'vue'
import BaseButton from '../atoms/BaseButton.vue'
import AppIcon from '../atoms/AppIcon.vue'

defineProps<{ label: string; icon: string }>()
const root = ref<HTMLElement>()
const panelId = useId()
const open = ref(false)

function close() {
  open.value = false
  root.value?.querySelector<HTMLButtonElement>('[data-filter-trigger]')?.focus({preventScroll: true})
}

function onEscape(event: KeyboardEvent) {
  if (!open.value) return
  event.preventDefault()
  event.stopPropagation()
  close()
}

function outside(event: Event) {
  if (!root.value?.contains(event.target as Node)) open.value = false
}

onMounted(() => {
  document.addEventListener('pointerdown', outside)
  document.addEventListener('focusin', outside)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', outside)
  document.removeEventListener('focusin', outside)
})
</script>
<template>
  <div ref="root" class="filter-pop" @keydown.esc="onEscape">
    <div class="switches">
      <BaseButton data-filter-trigger class="filter-trigger" :aria-expanded="open" :aria-controls="open ? panelId : undefined" @click="open = !open">
        <AppIcon :name="icon"/>
        {{ label }}
        <AppIcon name="expand_more"/>
      </BaseButton>
    </div>
    <Transition name="filter">
      <div v-if="open" :id="panelId" class="filter-panel" data-lenis-prevent>
        <slot :close="close"/>
      </div>
    </Transition>
  </div>
</template>
<style scoped>
.filter-pop {
  position: relative;
  min-width: 0
}

.switches {
  margin: 0
}

.switches button {
  width: 100%;
  justify-content: center;
  gap: var(--space-2)
}

button.filter-trigger[aria-expanded=true] {
  background: var(--surface-selected);
  color: var(--text-on-selected)
}

.filter-panel {
  position: absolute;
  inset-block-start: calc(100% + var(--space-2));
  z-index: 5;
  width: 100%;
  min-width: calc(var(--space-20) * 4);
  left: 50%;
  translate: -50%;
  background: var(--color-surface);
  padding: var(--space-4);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-floating-panel)
}

.filter-pop:first-child .filter-panel {
  left: 0;
  translate: none
}

.filter-pop:last-child .filter-panel {
  left: auto;
  right: 0;
  translate: none
}

.filter-enter-active, .filter-leave-active {
  transition: opacity var(--motion-feedback), transform var(--motion-list) var(--motion-easing)
}

.filter-enter-from, .filter-leave-to {
  opacity: 0;
  transform: translateY(calc(-1 * var(--space-2)))
}

@media (width < 768px) {
  .filter-panel {
    position: relative;
    inset: auto;
    translate: none;
    min-width: 0;
    box-shadow: none;
    padding: var(--space-2);
    margin-top: var(--space-2)
  }
}

@media (prefers-reduced-motion: reduce) {
  .filter-panel {
    transition: none
  }
}
</style>