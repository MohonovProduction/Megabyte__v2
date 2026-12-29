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
const emit = defineEmits<{ close: []; afterClose: [] }>()
const panel = ref<HTMLDialogElement>()
let returnTarget: HTMLElement | undefined
let restore = true
let generation = 0

function open(opener?: HTMLElement) {
  const dialog = panel.value
  if (!dialog) return dialog
  if (dialog.open) {
    // A close can be reversed while a fallback engine still owns the modal.
    if (dialog.hasAttribute('data-sheet-closing')) {
      generation++
      dialog.removeAttribute('data-sheet-closing')
      dialog.inert = false
      dialog.removeAttribute('aria-hidden')
      restore = true
      dialog.querySelector<HTMLElement>('button, [tabindex="0"]')?.focus({preventScroll:true})
    }
    return dialog
  }
  returnTarget = opener ?? props.opener ?? (document.activeElement instanceof HTMLElement ? document.activeElement : undefined)
  restore = true
  generation++
  dialog.inert = false
  dialog.removeAttribute('aria-hidden')
  dialog.showModal()
  return dialog
}

function canAnimateNativeExit() {
  return CSS.supports('overlay:auto') && CSS.supports('transition-behavior: allow-discrete')
}

function close(restoreFocus = true) {
  const dialog = panel.value
  if (!dialog?.open) return
  restore = restoreFocus
  // Navigation needs the modal released synchronously for heading focus.
  // Normal dismissal in engines without CSS top-layer overlay support (WebKit)
  // plays the visual exit while still modal, then performs native close.
  if (!restoreFocus || canAnimateNativeExit() || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    generation++
    dialog.removeAttribute('data-sheet-closing')
    dialog.close()
    return
  }
  if (dialog.hasAttribute('data-sheet-closing')) return
  const version = ++generation
  dialog.setAttribute('data-sheet-closing','')
  dialog.inert = true
  dialog.setAttribute('aria-hidden','true')
  const finish = () => {
    if (generation !== version || panel.value !== dialog || !dialog.open) return
    dialog.removeAttribute('data-sheet-closing')
    dialog.close()
  }
  const transitions = ownTransitions(dialog)
  if (transitions.length) void Promise.allSettled(transitions.map(animation=>animation.finished)).then(finish)
  else finish()
}

function cancel(event: Event) {
  // Native Escape still closes the native modal, with the same visual path.
  event.preventDefault()
  close()
}

function ownTransitions(dialog: HTMLDialogElement) {
  // Flush the discrete display/overlay transition after the native close.
  void getComputedStyle(dialog).display
  return dialog.getAnimations().filter(animation =>
    ['opacity','transform','display','overlay'].includes((animation as CSSTransition).transitionProperty))
}

function onClose() {
  const dialog = panel.value
  if (!dialog || dialog.open) return
  const version = ++generation
  dialog.inert = true
  dialog.setAttribute('aria-hidden','true')
  if (restore && returnTarget?.isConnected) returnTarget.focus({preventScroll: true})
  returnTarget = undefined
  emit('close')
  // Functionality and focus are already closed. Keep only the visual sheet
  // mounted until its CSS exit finishes; unsupported engines close instantly.
  const transitions = ownTransitions(dialog)
  if (!transitions.length) emit('afterClose')
  else void Promise.allSettled(transitions.map(animation => animation.finished)).then(() => {
    if (generation === version && panel.value === dialog && !dialog.open) emit('afterClose')
  })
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
  generation++
  if (panel.value?.open) {
    panel.value.close()
    if (restore && returnTarget?.isConnected) returnTarget.focus({preventScroll: true})
  }
})
defineExpose({open, close})
</script>
<template>
  <dialog ref="panel" class="dialog-sheet" :class="variant === 'toc' ? 'toc-sheet' : 'dialog-sheet--filter'"
          :aria-label="label" @close="onClose" @cancel="cancel" @click="backdrop">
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
  .dialog-sheet {
    --sheet-closed-offset: var(--motion-spatial-offset);
    opacity: 0;
    transform: translateY(var(--sheet-closed-offset));
    transition: opacity var(--motion-spatial-exit) var(--motion-easing),
                transform var(--motion-spatial-exit) var(--motion-easing);
  }
  .dialog-sheet--filter { --sheet-closed-offset: 100%; }
  .dialog-sheet[open] {
    opacity: 1;
    transform: none;
    transition-duration: var(--motion-spatial-panel);
  }
  .dialog-sheet:not([open]), .dialog-sheet[data-sheet-closing] { pointer-events: none; }
  .dialog-sheet[open][data-sheet-closing] {
    opacity: 0;
    transform: translateY(var(--sheet-closed-offset));
    transition-duration: var(--motion-spatial-exit);
  }
  .dialog-sheet::backdrop {
    opacity: 0;
    transition: opacity var(--motion-spatial-exit) var(--motion-easing);
    pointer-events: none;
  }
  .dialog-sheet[open]::backdrop {
    opacity: 1;
    transition-duration: var(--motion-spatial-panel);
    pointer-events: auto;
  }
  .dialog-sheet[open][data-sheet-closing]::backdrop {
    opacity: 0;
    transition-duration: var(--motion-spatial-exit);
    pointer-events: none;
  }
  /* Native close() happens immediately. Modern engines keep the visual top
     layer until the discrete exit completes; older engines close natively. */
  @supports (transition-behavior: allow-discrete) and (overlay: auto) {
    .dialog-sheet {
      transition-property: opacity, transform, display, overlay;
      transition-behavior: normal, normal, allow-discrete, allow-discrete;
    }
    .dialog-sheet::backdrop {
      transition-property: opacity, display, overlay;
      transition-behavior: normal, allow-discrete, allow-discrete;
    }
  }
  @starting-style {
    .dialog-sheet[open] {
      opacity: 0;
      transform: translateY(var(--sheet-closed-offset));
    }
    .dialog-sheet[open]::backdrop { opacity: 0; }
  }
}

/* The native dialog/display/overlay transitions retain sole ownership of the
   sheet on both engines. Mobile exit has a dedicated duration and late fade so
   the panel remains visible during the actual slide. Desktop motion and the
   existing native lifecycle stay unchanged. */
@media (max-width: 800px) and (prefers-reduced-motion: no-preference) {
  .dialog-sheet.toc-sheet {
    --sheet-closed-offset: calc(100% + var(--toc-sheet-edge));
  }
  .dialog-sheet:not([open]), .dialog-sheet[open][data-sheet-closing] {
    transition-duration: var(--motion-sheet-exit-duration);
    transition-timing-function: var(--motion-sheet-exit-opacity-easing),
                                var(--motion-sheet-exit-easing),
                                var(--motion-easing), var(--motion-easing);
  }
  .dialog-sheet:not([open])::backdrop, .dialog-sheet[open][data-sheet-closing]::backdrop {
    transition-duration: var(--motion-sheet-exit-duration);
    transition-timing-function: var(--motion-sheet-exit-opacity-easing), var(--motion-easing), var(--motion-easing);
  }
  .dialog-sheet[open]:not([data-sheet-closing]) {
    transition-timing-function: var(--motion-easing), var(--motion-sheet-enter-easing),
                                var(--motion-easing), var(--motion-easing);
  }
}
</style>
