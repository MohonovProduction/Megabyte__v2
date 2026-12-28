<script setup lang="ts">
import {computed, onMounted, onScopeDispose, ref, watch} from 'vue'
import {useRoute} from 'vue-router'
import {asciiFrame, ASCII_FRAME_COUNT} from '@/utils/asciiArt'
import {milliseconds} from '@/utils/motion'
import {useMotionPreferences} from '@/motion/preferences'
import {updateMetadata} from '@/utils/pageMetadata'
import source from '@/content/ascii-art.txt?raw'

const props = defineProps<{inline?: boolean}>()
const page = ref<HTMLElement>()
const frame = ref(0)
const art = computed(()=>asciiFrame(source.slice(0,-1),frame.value))
const {reduced} = useMotionPreferences()
const route = useRoute()
let inView = false
let observer: IntersectionObserver | undefined
let timer: number | undefined
function sync() {
    if(timer!==undefined) window.clearInterval(timer)
    timer=undefined
    if(reduced.value) {frame.value=0;return}
    if(!page.value || !inView || document.hidden) return
    const delay = milliseconds(getComputedStyle(page.value).getPropertyValue('--motion-ascii-frame'))
    if(delay>0) timer=window.setInterval(()=>{frame.value=(frame.value+1)%ASCII_FRAME_COUNT},delay)
}
watch(reduced,sync)
onMounted(()=>{
    if(!props.inline) updateMetadata(route.path,{title:'404 — Страница не найдена',description:'такого байта не существует',notFound:true})
    observer=new IntersectionObserver(entries=>{
        inView=Boolean(entries[0]?.isIntersecting)
        sync()
    })
    if(page.value) observer.observe(page.value)
    document.addEventListener('visibilitychange',sync)
})
onScopeDispose(()=>{
    observer?.disconnect()
    document.removeEventListener('visibilitychange',sync)
    if(timer!==undefined) window.clearInterval(timer)
})
</script>

<template>
  <div ref="page" class="not-found-page tw:grid tw:place-items-center tw:relative tw:overflow-hidden tw:min-w-0"
       :class="inline ? 'not-found-page--inline' : 'tw:page-container tw:mx-auto tw:min-h-reader-min-height'">
    <pre class="not-found-page__art" aria-hidden="true">{{ art }}</pre>
    <div class="not-found-page__copy tw:grid tw:justify-items-center tw:gap-4 tw:text-center tw:w-full">
      <component :is="inline ? 'h3' : 'h1'" class="not-found-page__code">404</component>
      <p class="not-found-page__message">такого байта не существует</p>
    </div>
  </div>
</template>
<style scoped>
.not-found-page { isolation: isolate; }
.not-found-page--inline { min-block-size: var(--reader-min-height); }
.not-found-page__art {
  position: absolute;
  inset: auto;
  margin: 0;
  white-space: pre;
  font: normal var(--not-found-art-size) / 1 var(--font-mono);
  letter-spacing: normal;
  color: var(--not-found-art-ink);
  /* The exact source has four empty leading rows and one trailing row.
     Center the painted mask rather than the padded source rectangle. */
  transform: translateY(calc(-1.5 * var(--not-found-art-size)));
  pointer-events: none;
  user-select: none;
}
.not-found-page__copy { position: relative; }
.not-found-page__code { font: var(--type-not-found); margin: 0; letter-spacing: normal; }
.not-found-page__message { font: var(--type-not-found-message); margin: 0; }
</style>
