<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
const sections = ref<{id:string; title:string}[]>([])
const active = ref('')
const dialog = ref<HTMLDialogElement>()
const trigger = ref<HTMLButtonElement>()
const sheetOpen = ref(false)
let movingToHeading = false
const expanded = ref(false)
let pointerInside = false
function pointerEnter() {
  pointerInside = true
  expanded.value = true
}
function pointerLeave(event: MouseEvent) {
  pointerInside = false
  expanded.value = expanded.value && (event.currentTarget as HTMLElement).matches(':focus-within')
}
function leaveFocus(event: FocusEvent) {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null) && !pointerInside) {
    expanded.value = false
  }
}
let headings: HTMLElement[] = []
let initialScroll: number | undefined
function update() {
  const current = headings.filter(el => el.getBoundingClientRect().top <= window.innerHeight * .3).pop()
  active.value = (current ?? headings[0])?.id ?? ''
}
onMounted(() => {
  headings = Array.from(document.querySelectorAll<HTMLElement>('.reader-prose [id^="section-"]'))
  sections.value = headings.map(el => ({ id: el.id, title: el.innerText }))
  update()
  window.addEventListener('scroll', update, { passive: true })
  // The initial router scroll can run while the article is still loading.
  let anchor = window.location.hash.slice(1)
  try { anchor = decodeURIComponent(anchor) } catch { /* malformed URL */ }
  if (headings.some(heading => heading.id === anchor)) {
    initialScroll = requestAnimationFrame(() => jump(anchor))
  }
})
onUnmounted(() => {
  window.removeEventListener('scroll', update)
  if (initialScroll !== undefined) cancelAnimationFrame(initialScroll)
})
function jump(id: string) {
  if (dialog.value?.open) {
    movingToHeading = true
    dialog.value.close()
  }
  expanded.value = false
  const heading = document.getElementById(id)
  heading?.focus({preventScroll:true})
  heading?.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'})
}
function open() {
  const panel = dialog.value
  if (!panel || panel.open) return
  panel.showModal()
  sheetOpen.value = true
  const item = panel.querySelector<HTMLElement>('[aria-current]')
  if (item) panel.scrollTop += item.getBoundingClientRect().top - panel.getBoundingClientRect().top - (panel.querySelector('header')?.offsetHeight ?? 0)
}
function onClose() {
  sheetOpen.value = false
  if (!movingToHeading) trigger.value?.focus({ preventScroll: true })
  movingToHeading = false
}
</script>
<template>
  <template v-if="sections.length">
    <nav class="toc" aria-label="Оглавление" :class="{expanded}"
      @mouseenter="pointerEnter" @mouseleave="pointerLeave"
      @focusin="expanded = true" @focusout="leaveFocus"
      @keydown.esc.stop="expanded = false">
      <a v-for="s in sections" :key="s.id" :href="'#'+s.id" :aria-label="s.title"
        :aria-current="active === s.id ? 'location' : undefined" @click.prevent="jump(s.id)">
        <span>{{ s.title }}</span><i/>
      </a>
    </nav>
    <button ref="trigger" class="toc-trigger" aria-label="Оглавление" aria-haspopup="dialog" :aria-expanded="sheetOpen" @click="open">
      <i v-for="s in sections" :key="s.id" :class="{active:active === s.id}"/>
    </button>
    <dialog ref="dialog" class="toc-sheet" aria-label="Оглавление" @close="onClose" @click.self="dialog?.close()">
      <div>
        <header>Оглавление <button aria-label="Закрыть" @click="dialog?.close()">×</button></header>
        <a v-for="s in sections" :key="s.id" :href="'#'+s.id"
          :aria-current="active === s.id ? 'location' : undefined" @click.prevent="jump(s.id)">{{ s.title }}</a>
      </div>
    </dialog>
  </template>
</template>
