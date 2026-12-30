<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref} from 'vue'
import IconButton from '@/components/atoms/IconButton.vue'
import {surfaceRevealFrames} from '@/motion/presets'
import {resolveMotionTokens} from '@/motion/tokens'
import {subscribeMotionPreferences} from '@/motion/preferences'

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
let entrance: Animation | undefined
let unsubscribe: (()=>void) | undefined

function finishEntry(dialog: HTMLDialogElement, freeze = false) {
  if (!entrance) return
  const transform=freeze?getComputedStyle(dialog).transform:'none'
  // Match the style before releasing animation fill; native dialog CSS
  // resumes ownership only when closing or after the exact resting pose.
  dialog.style.transform=transform
  const old=entrance
  entrance=undefined
  old.cancel()
  // WebKit can use the underlying resting style as the start of the exit
  // if the frozen inline pose and owner switch are coalesced. Commit this
  // exact pose while transform transitions are still disabled.
  if(freeze)void getComputedStyle(dialog).transform
  dialog.removeAttribute('data-sheet-entering')
  if(!freeze)dialog.style.removeProperty('transform')
}

function beginEntry(dialog: HTMLDialogElement, from?: string) {
  const tokens=resolveMotionTokens(dialog)
  const transform=from??getComputedStyle(dialog).transform
  const y=transform==='none'?0:new DOMMatrixReadOnly(transform).m42
  const plan=surfaceRevealFrames(tokens,y,matchMedia('(prefers-reduced-motion: reduce)').matches)
  if(!plan.duration||!y||!dialog.animate) {
    dialog.removeAttribute('data-sheet-entering')
    dialog.style.removeProperty('transform')
    return
  }
  dialog.style.transform='none'
  const animation=dialog.animate(plan.progress.map(p=>({transform:`translateY(${y*(1-p)}px)`})),
    {duration:plan.duration,easing:'linear',fill:'both'})
  entrance=animation
  const time=document.timeline.currentTime
  if(time!==null)animation.startTime=time
  const finish=()=>{if(entrance===animation)finishEntry(dialog)}
  void animation.finished.then(finish,finish)
}

function prepareEntry(dialog: HTMLDialogElement, from?: string) {
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!dialog.animate)return false
  dialog.setAttribute('data-sheet-entering','')
  dialog.style.transform=from??'translateY(var(--sheet-closed-offset))'
  return true
}

function open(opener?: HTMLElement) {
  const dialog = panel.value
  if (!dialog) return dialog
  if (dialog.open) {
    // A close can be reversed while a fallback engine still owns the modal.
    if (dialog.hasAttribute('data-sheet-closing')) {
      generation++
      const from=getComputedStyle(dialog).transform
      const animate=prepareEntry(dialog,from)
      dialog.removeAttribute('data-sheet-closing')
      dialog.inert = false
      dialog.removeAttribute('aria-hidden')
      restore = true
      dialog.querySelector<HTMLElement>('button, [tabindex="0"]')?.focus({preventScroll:true})
      if(animate)beginEntry(dialog,from)
    }
    return dialog
  }
  returnTarget = opener ?? props.opener ?? (document.activeElement instanceof HTMLElement ? document.activeElement : undefined)
  restore = true
  generation++
  dialog.inert = false
  dialog.removeAttribute('aria-hidden')
  // A modern engine can still be painting an already closed dialog in its
  // top layer. Reverse its actual interpolated position, not a fresh 100%.
  const from=ownTransitions(dialog).some(a=>(a as CSSTransition).transitionProperty==='transform')
    ?getComputedStyle(dialog).transform:undefined
  const animate=prepareEntry(dialog,from)
  dialog.showModal()
  if(animate)beginEntry(dialog,from)
  return dialog
}

function canAnimateNativeExit() {
  return CSS.supports('overlay:auto') && CSS.supports('transition-behavior: allow-discrete')
}

function close(restoreFocus = true) {
  const dialog = panel.value
  if (!dialog?.open) return
  restore = restoreFocus
  if(dialog.hasAttribute('data-sheet-closing'))return
  // Release the entrance owner at its current visual pose, not at rest.
  // Removing the inline transform and applying the closing state in the
  // same turn lets the native CSS exit interpolate from that frozen pose.
  finishEntry(dialog,true)
  // Navigation needs the modal released synchronously for heading focus.
  // Normal dismissal in engines without CSS top-layer overlay support (WebKit)
  // plays the visual exit while still modal, then performs native close.
  if (!restoreFocus || canAnimateNativeExit() || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    generation++
    dialog.removeAttribute('data-sheet-closing')
    dialog.close()
    dialog.style.removeProperty('transform')
    return
  }
  const version = ++generation
  dialog.setAttribute('data-sheet-closing','')
  dialog.style.removeProperty('transform')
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
  unsubscribe=subscribeMotionPreferences(next=>{
    if(next.reduced&&panel.value)finishEntry(panel.value)
  })
  if (props.autoOpen) open()
})
onBeforeUnmount(() => {
  generation++
  unsubscribe?.()
  if(panel.value)finishEntry(panel.value)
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
  /* The sampled spring owns only entrance position; CSS owns opacity,
     overlay/display and all exits. Keep the top-layer lifecycle native. */
  .dialog-sheet[data-sheet-entering] {
    transition-property: opacity;
  }
  @starting-style {
    .dialog-sheet[open] {
      opacity: 0;
      transform: translateY(var(--sheet-closed-offset));
    }
    .dialog-sheet[open]::backdrop { opacity: 0; }
  }
}

/* Native dialog/display/overlay transitions retain ownership of the sheet
   exit on both engines. Mobile exit has a dedicated duration and late fade so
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
}
</style>
