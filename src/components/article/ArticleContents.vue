<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import {resolveMotionTokens} from '@/motion/tokens'
import {surfaceRevealFrames} from '@/motion/presets'
import {currentMotionPreferences, subscribeMotionPreferences} from '@/motion/preferences'
import DialogSheet from '@/components/molecules/DialogSheet.vue'
import { jumpToPageTarget } from '@/utils/pageScroll'
const sections = ref<{id:string; title:string}[]>([])
const active = ref('')
const dialog = ref<InstanceType<typeof DialogSheet>>()
const trigger = ref<HTMLButtonElement>()
const sheetOpen = ref(false)
const expanded = ref(false)
const navigation = ref<HTMLElement>()
let unsubscribeMotion: (()=>void) | undefined

function configureExpansion() {
  const nav = navigation.value
  if (!nav?.parentElement || !expanded.value || nav.offsetWidth === 0) return
  const from = nav.getBoundingClientRect()
  // max-content + a max-width cap previously stopped painting the width
  // before the transition landed. Measure its actual natural expanded width
  // without mutating the interactive rail or letting the twin enter layout.
  const measurement = nav.cloneNode(true) as HTMLElement
  measurement.classList.add('expanded')
  measurement.inert = true
  measurement.setAttribute('aria-hidden','true')
  measurement.style.cssText = 'visibility:hidden;pointer-events:none;transition:none;width:max-content;max-width:var(--toc-expanded-max-width)'
  nav.parentElement.append(measurement)
  const target = measurement.getBoundingClientRect()
  measurement.remove()
  // Bound the *whole rail's* vertical/horizontal crest, not every row
  // independently. CSS still owns actual width/height and interruption.
  const travel = Math.max(Math.abs(target.width-from.width),Math.abs(target.height-from.height))
  const plan = surfaceRevealFrames(resolveMotionTokens(nav),travel,currentMotionPreferences().reduced)
  const easing = 'linear(' + plan.progress.map(value=>Number(value.toFixed(5))).join(', ') + ')'
  const supported = CSS.supports('transition-timing-function',easing)
  const style = getComputedStyle(nav)
  nav.style.setProperty('--toc-expanded-width',target.width+'px')
  nav.style.setProperty('--toc-expand-duration',supported ? plan.duration+'ms' : style.getPropertyValue('--motion-spatial-list'))
  nav.style.setProperty('--toc-expand-easing',supported ? easing : style.getPropertyValue('--motion-easing'))
}

watch(expanded, configureExpansion, {flush:'pre'})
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
function update() {
  const current = headings.filter(el => el.getBoundingClientRect().top <= window.innerHeight * .3).pop()
  active.value = (current ?? headings[0])?.id ?? ''
}
onMounted(() => {
  headings = Array.from(document.querySelectorAll<HTMLElement>('.reader-prose :is(h1,h2,h3,h4,h5,h6)[id^="section-"]'))
  sections.value = headings.map(el => ({ id: el.id, title: el.querySelector<HTMLElement>('.anchor-heading__title')?.innerText ?? el.innerText }))
  update()
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize',configureExpansion,{passive:true})
  unsubscribeMotion=subscribeMotionPreferences(configureExpansion)
})
onUnmounted(() => {
  window.removeEventListener('scroll', update)
  window.removeEventListener('resize',configureExpansion)
  unsubscribeMotion?.()
})
function jump(id: string) {
  if (sheetOpen.value) dialog.value?.close(false)
  expanded.value = false
  const heading = headings.find(item => item.id === id)
  if (heading) jumpToPageTarget(heading)
}
function open() {
  if (sheetOpen.value) return
  const panel = dialog.value?.open(trigger.value)
  if (!panel) return
  sheetOpen.value = true
  const item = panel.querySelector<HTMLElement>('[aria-current]')
  if (item) {
    const current = item.getBoundingClientRect()
    const frame = panel.getBoundingClientRect()
    const headerBottom = panel.querySelector('header')?.getBoundingClientRect().bottom ?? frame.top
    if (current.top < headerBottom || current.bottom > frame.bottom) {
      panel.scrollTop += current.top - headerBottom
    }
  }
}
function onClose() {
  sheetOpen.value = false
}
</script>
<template>
  <template v-if="sections.length">
    <nav ref="navigation" class="toc" aria-label="Оглавление" :class="{expanded}"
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
    <DialogSheet ref="dialog" label="Оглавление" close-label="Закрыть оглавление" variant="toc" @close="onClose">
      <div class="toc-sheet__links">
        <a v-for="s in sections" :key="s.id" :href="'#'+s.id"
          :aria-current="active === s.id ? 'location' : undefined" @click.prevent="jump(s.id)">{{ s.title }}</a>
      </div>
    </DialogSheet>
  </template>
</template>
