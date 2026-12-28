<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref} from 'vue'
import IconButton from '@/components/atoms/IconButton.vue'

const props = withDefaults(defineProps<{
  label: string;
  variant?: 'filter' | 'toc';
  autoOpen?: boolean;
  opener?: HTMLElement;
  closeLabel?: string
}>(), {variant: 'filter', autoOpen: false, closeLabel: 'Закрыть'})
const emit = defineEmits<{ close: [] }>()
const panel = ref<HTMLDialogElement>()
let returnTarget: HTMLElement | undefined
let restore = true

function open(opener?: HTMLElement) {
  const dialog = panel.value
  if (!dialog || dialog.open) return dialog
  returnTarget = opener ?? props.opener ?? (document.activeElement instanceof HTMLElement ? document.activeElement : undefined)
  restore = true
  dialog.showModal()
  return dialog
}

function close(restoreFocus = true) {
  restore = restoreFocus
  if (panel.value?.open) panel.value.close()
}

function onClose() {
  if (restore && returnTarget?.isConnected) returnTarget.focus({preventScroll: true})
  returnTarget = undefined
  emit('close')
}

function backdrop(event: MouseEvent) {
  if (event.target !== panel.value) return
  const rect = panel.value.getBoundingClientRect()
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close()
}

onMounted(() => {
  if (props.autoOpen) open()
})
onBeforeUnmount(() => {
  if (panel.value?.open) {
    panel.value.close()
    if (restore && returnTarget?.isConnected) returnTarget.focus({preventScroll: true})
  }
})
defineExpose({open, close})
</script>
<template>
  <dialog ref="panel" class="dialog-sheet" :class="variant === 'toc' ? 'toc-sheet' : 'dialog-sheet--filter'"
          :aria-label="label" @close="onClose" @click="backdrop">
    <div :class="{ 'dialog-sheet__body': variant === 'filter' }">
      <header :class="{ 'dialog-sheet__header': variant === 'filter' }">
        <slot name="heading"><h2 v-if="variant === 'filter'">{{ label }}</h2><span v-else>{{ label }}</span></slot>
        <IconButton :class="{ 'toc-sheet__close': variant === 'toc' }" :label="closeLabel" icon="close" @click="close()"/>
      </header>
      <slot/>
    </div>
  </dialog>
</template>
<style scoped>
:global(html:has(.dialog-sheet[open])) {
  overflow: hidden;
}

.dialog-sheet--filter {
  width: 100%;
  max-width: none;
  max-height: var(--sheet-filter-max-height);
  margin: auto 0 0;
  border: 0;
  border-radius: var(--radius-card) var(--radius-card) 0 0;
  background: var(--color-surface);
  color: var(--text-primary);
  padding: 0;
  overscroll-behavior: contain;
}

.dialog-sheet--filter::backdrop {
  background: var(--overlay-backdrop);
}

.dialog-sheet__body {
  padding: var(--space-4);
  padding-block-end: calc(var(--space-6) + env(safe-area-inset-bottom));
}

.dialog-sheet__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-2);
  margin: 0 0 var(--space-4);
}

.dialog-sheet__header h2 {
  margin: 0;
  font: var(--type-compact);
  color: var(--text-primary);
}

.toc-sheet .toc-sheet__close {
  --control-surface: transparent;
}

.toc-sheet .toc-sheet__close:hover {
  --control-surface: var(--surface-control);
  color: var(--text-primary);
}

@media (prefers-reduced-motion: no-preference) {
  .dialog-sheet--filter {
    transition: transform var(--motion-panel) var(--motion-easing);
  }

  @starting-style {
    .dialog-sheet--filter[open] {
      transform: translateY(100%);
    }
  }
}
</style>
