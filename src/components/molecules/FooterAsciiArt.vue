<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {useRoute} from 'vue-router'
import {useAsciiFrames} from '@/composables/useAsciiFrames'
import first from '@/content/footer-art/1.txt?raw'
import second from '@/content/footer-art/2.txt?raw'
import third from '@/content/footer-art/3.txt?raw'
import fourth from '@/content/footer-art/4.txt?raw'
import fifth from '@/content/footer-art/5.txt?raw'
import sixth from '@/content/footer-art/6.txt?raw'
import seventh from '@/content/footer-art/7.txt?raw'
import eighth from '@/content/footer-art/8.txt?raw'
import ninth from '@/content/footer-art/9.txt?raw'
import tenth from '@/content/footer-art/10.txt?raw'

// Trim only empty outer padding, never gaps within the painted mask.
function mask(source: string) {
  const lines = source.split(/\r?\n/)
  while (lines.length && !lines[0].trim()) lines.shift()
  while (lines.length && !lines.at(-1)?.trim()) lines.pop()
  const occupied = lines.filter(line => line.trim())
  const left = Math.min(...occupied.map(line => line.search(/\S/)))
  const right = Math.max(...occupied.map(line => line.trimEnd().length))
  return {source: lines.map(line => line.padEnd(right).slice(left, right)).join('\n'), rows: lines.length, columns: right - left}
}
const masks = [first, second, third, fourth, fifth, sixth, seventh, eighth, ninth, tenth].map(mask)
const index = ref(Math.floor(Math.random() * masks.length))
const route = useRoute()
watch(() => route.path, () => {
  index.value = (index.value + 1 + Math.floor(Math.random() * (masks.length - 1))) % masks.length
})
const current = computed(() => masks[index.value])
const element = ref<HTMLElement>()
const art = useAsciiFrames(element, computed(() => current.value.source))
</script>

<template>
  <div ref="element" class="footer-ascii tw:z-0 tw:absolute tw:bottom-0 tw:right-0 tw:grid tw:place-items-center tw:overflow-hidden tw:pointer-events-none tw:select-none"
       aria-hidden="true" :data-art="index + 1"
       :style="{ '--art-columns': current.columns, '--art-rows': current.rows }">
    <pre class="footer-ascii__mask">{{ art }}</pre>
  </div>
</template>

<style scoped>
.footer-ascii {
  transform: scale(3) /*translate(200%, 200%)*/;
  container-type: size;
  inline-size: min(100%, calc(var(--footer-logo-width) + var(--space-12)));
  block-size: var(--footer-art-height);
}
.footer-ascii__mask {
  margin: 0;
  white-space: pre;
  font: normal min(calc(100cqi / var(--art-columns) / .65), calc(100cqb / var(--art-rows))) / 1 var(--font-mono);
  letter-spacing: normal;
  color: var(--footer-art-ink);
}
</style>
