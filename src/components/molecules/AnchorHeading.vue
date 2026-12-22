<script setup lang="ts">
import { nextTick, onScopeDispose, ref } from 'vue'
import AppIcon from '@/components/atoms/AppIcon.vue'

const props = withDefaults(defineProps<{ id: string; as?: string; inGutter?: boolean }>(), { as: 'h2' })
const copied = ref(false)
const manual = ref('')
const input = ref<HTMLInputElement>()
const button = ref<HTMLButtonElement>()
let timer: ReturnType<typeof setTimeout> | undefined
let generation = 0

async function copy() {
  const request = ++generation
  clearTimeout(timer)
  copied.value = false
  manual.value = ''
  const url = new URL(window.location.href)
  url.hash = encodeURIComponent(props.id)
  try {
    await navigator.clipboard.writeText(url.href)
    if (request !== generation) return
    copied.value = true
    timer = setTimeout(() => { copied.value = false }, 2500)
  } catch {
    if (request !== generation) return
    manual.value = url.href
    await nextTick()
    input.value?.focus({ preventScroll: true })
    input.value?.select()
  }
}

function copyFromTitle(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('a, button, input, select, textarea')) return
  if (window.getSelection()?.type !== 'Range') void copy()
}

function dismiss() {
  manual.value = ''
  button.value?.focus({ preventScroll: true })
}

onScopeDispose(() => { generation++; clearTimeout(timer) })
</script>

<template>
  <component :is="as" :id="id" class="anchor-heading" :class="{ 'anchor-heading--in-gutter': inGutter }" :aria-labelledby="`${id}-anchor-label`" tabindex="-1">
    <button ref="button" class="anchor-heading__button" type="button" aria-label="Скопировать ссылку на раздел"
            :aria-describedby="`${id}-anchor-label`" @click="copy">
      <AppIcon name="link" :size="inGutter ? 16 : 20" />
    </button>
    <span :id="`${id}-anchor-label`" class="anchor-heading__title" @click="copyFromTitle"><slot/></span>
    <span class="anchor-heading__notice" :class="{ 'sr-only': !copied }" role="status">{{ copied ? 'Ссылка скопирована' : '' }}</span>
    <span v-if="manual" class="anchor-heading__notice anchor-heading__notice--manual" @keydown.esc.stop="dismiss">
      <label>
        Не удалось скопировать автоматически. Скопируй ссылку вручную:
        <input ref="input" type="text" readonly :value="manual" />
      </label>
      <button type="button" class="editorial-button" @click="dismiss">Закрыть</button>
    </span>
  </component>
</template>

<style scoped>
.anchor-heading {
  position: relative;
  display: grid;
  grid-template-columns: var(--size-tap) minmax(0, 1fr);
  align-items: start;
  min-inline-size: 0;
  overflow-wrap: anywhere;
}
.anchor-heading--in-gutter { grid-template-columns: minmax(0, 1fr); }
.anchor-heading--in-gutter .anchor-heading__button {
  position: absolute;
  inset-inline-end: 100%;
  inset-block-start: 50%;
  transform: translateY(-50%);
  inline-size: min(var(--page-gutter), var(--size-tap));
}
.anchor-heading--in-gutter .anchor-heading__notice:not(.sr-only) {
  inset-inline-start: 0;
  max-inline-size: 100%;
}
.anchor-heading__title { min-inline-size: 0; cursor: pointer; justify-self: start; }
.anchor-heading__button {
  display: grid;
  place-items: center;
  inline-size: var(--size-tap);
  min-block-size: var(--size-tap);
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-muted);
  font: var(--type-body);
  cursor: pointer;
}
.anchor-heading__button:hover { color: var(--color-ink); }
.anchor-heading__button:focus-visible { outline: var(--focus-width) solid var(--color-accent); outline-offset: calc(-1 * var(--focus-width)); }
@media (hover: hover) and (pointer: fine) {
  .anchor-heading__button { opacity: 0; }
  .anchor-heading:is(:hover, :focus-within) .anchor-heading__button { opacity: 1; }
}
@media (prefers-reduced-motion: no-preference) {
  .anchor-heading__button { transition: opacity var(--motion-feedback) var(--motion-easing); }
}
.anchor-heading__notice:not(.sr-only) {
  position: absolute;
  z-index: 3;
  inset-block-start: 100%;
  inset-inline-start: var(--size-tap);
  max-inline-size: calc(100% - var(--size-tap));
  background: var(--color-ink);
  color: var(--color-surface);
  font: var(--type-meta);
  border-radius: var(--radius-small);
  padding: var(--space-2) var(--space-3);
}
.anchor-heading__notice--manual { display: grid; gap: var(--space-2); }
.anchor-heading__notice label { display: grid; gap: var(--space-1); }
.anchor-heading__notice input { min-inline-size: 0; inline-size: 100%; color: var(--color-ink); }
</style>
