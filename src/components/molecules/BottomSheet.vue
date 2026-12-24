<script setup lang="ts">
import { onMounted, ref } from 'vue'
import IconButton from '../atoms/IconButton.vue'
defineProps<{ label: string }>()
defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
onMounted(() => dialog.value?.showModal())
</script>
<template>
  <dialog ref="dialog" :aria-label="label" @close="$emit('close')" @click.self="dialog?.close()">
    <div class="sheet-body">
      <div class="sheet-head switches"><h2>{{ label }}</h2><IconButton label="Закрыть" icon="close" @click="dialog?.close()"/></div>
      <slot/>
    </div>
  </dialog>
</template>
<style scoped>
:global(html:has(dialog[open])) { overflow:hidden }
dialog { width:100%; max-width:none; max-height:85dvh; margin:auto 0 0; border:0; border-radius:var(--radius-card) var(--radius-card) 0 0; background:var(--color-surface); color:var(--color-ink); padding:0; overscroll-behavior:contain }
dialog::backdrop { background:color-mix(in srgb,var(--color-ink) 35%, transparent) }
.sheet-body { padding:var(--space-4); padding-bottom:calc(var(--space-6) + env(safe-area-inset-bottom)) }
.sheet-head { margin:0 0 var(--space-4); justify-content:space-between; align-items:center }
.sheet-head h2 { background:none; padding:0; margin:0; font:var(--type-compact); cursor:default; color:var(--color-ink) }
.sheet-head button { padding:0; justify-content:center }
@media(prefers-reduced-motion:no-preference){ dialog { transition:transform var(--motion-panel) var(--motion-easing) } @starting-style { dialog[open] { transform:translateY(100%) } } }
</style>
