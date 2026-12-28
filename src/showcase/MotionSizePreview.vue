<script setup lang="ts">
import { computed, nextTick, onMounted, onScopeDispose, ref, watch } from 'vue'
import { animate, motion, useMotionValue } from 'motion-v'
import BaseButton from '@/components/atoms/BaseButton.vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import { playbackAction } from '@/utils/playbackAction'
import { resizeAnticipation, resizeTransition } from '@/motion/presets'
import type { MotionTokens } from '@/motion/tokens'

const props = defineProps<{ tokens: MotionTokens; reduced: boolean; axis: 'width' | 'height' }>()
const expanded = ref(false)
const shell = ref<HTMLElement>()
const natural = ref<HTMLElement>()
const action = computed(() => playbackAction(expanded.value ? 'playing' : 'idle'))
const dimension = useMotionValue(0)
let controls: ReturnType<typeof animate> | undefined
let generation = 0

function reset() {
  generation++
  controls?.stop()
  controls = undefined
  if (shell.value) shell.value.style.removeProperty(props.axis)
}

function startSpring(to: number, version: number, growing: boolean) {
  if (version !== generation) return
  const transition = resizeTransition(props.tokens, props.reduced, growing)
  controls = animate(dimension, to, {
    ...transition,
    onComplete: () => { if (version === generation) reset() },
  })
}

async function toggle() {
  const box = shell.value
  const content = natural.value
  if (!box || !content) return
  const from = box.getBoundingClientRect()[props.axis]
  const version = ++generation
  const wasAnimating = !!controls
  controls?.stop()
  controls = undefined
  // Set the actual logical size before Vue reflows its content.
  if (!props.reduced) {
    if (!wasAnimating) dimension.jump(from)
    box.style.setProperty(props.axis, from + 'px')
  }
  expanded.value = !expanded.value
  await nextTick()
  if (version !== generation || !box.isConnected) return
  if (props.reduced) { reset(); return }
  const to = content.getBoundingClientRect()[props.axis]
  if (Math.abs(to - from) < 1) { reset(); return }
  const preparation = resizeAnticipation(props.tokens, from, to)
  if (preparation !== undefined) {
    controls = animate(dimension, preparation, {
      type: 'tween', duration: props.tokens.resize.anticipationDuration, ease: 'easeOut',
      onComplete: () => startSpring(to, version, to > from),
    })
  } else {
    startSpring(to, version, to > from)
  }
}
const unsubscribe = dimension.on('change', value => {
  shell.value?.style.setProperty(props.axis, Math.max(0, value) + 'px')
})
watch(() => props.reduced, reset)
onMounted(() => window.addEventListener('resize', reset, { passive: true }))
onScopeDispose(() => {
  reset()
  unsubscribe()
  window.removeEventListener('resize', reset)
})
</script>

<template>
  <div v-if="axis === 'width'" ref="shell" class="motion-lab-size motion-lab-size--width" data-motion-size="width">
    <div ref="natural" class="motion-lab-size__natural">
      <BaseButton class="motion-lab-size__play" :motion-feedback="false" variant="primary" :aria-label="action.text" @click="toggle">
        <motion.span :key="String(expanded)" class="tw:inline-flex tw:items-center tw:gap-2"
                     :initial="reduced ? false : { opacity: 0 }" :animate="{ opacity: 1 }"
                     :transition="{ type:'tween', duration: reduced ? 0 : tokens.contentSwap }">
          <AppIcon :name="action.icon"/>{{ action.text }}
        </motion.span>
      </BaseButton>
    </div>
  </div>
  <div v-else class="tw:grid tw:gap-3 tw:min-w-0">
    <BaseButton class="tw:justify-self-start" :aria-expanded="expanded" @click="toggle">
      {{ expanded ? 'Свернуть контейнер' : 'Раскрыть контейнер' }}
    </BaseButton>
    <div ref="shell" class="motion-lab-size motion-lab-size--height" data-motion-size="height">
      <div ref="natural" class="tw:grid tw:gap-2 tw:p-4">
        <p>Мегабайт: печатные выпуски</p>
        <motion.p v-if="expanded" :initial="reduced ? false : { opacity: 0 }" :animate="{ opacity: 1 }"
                  :transition="{ type:'tween', duration: reduced ? 0 : tokens.contentSwap }">
          Газеты, журналы, подкасты и статьи. Редакция рассказывает о событиях, науке, культуре и студенческой жизни.
          Здесь размер контейнера следует за реальной высотой текста.
        </motion.p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.motion-lab-size { overflow: clip; }
.motion-lab-size--width {
  display: inline-flex;
  justify-content: center;
  justify-self: start;
  border-radius: var(--radius-pill);
  background: var(--surface-accent);
  min-inline-size: var(--size-tap);
}
.motion-lab-size__natural { display: inline-flex; inline-size: max-content; flex: none; }
.motion-lab-size__play.ds-button,
.motion-lab-size__play.ds-button.ds-button--primary:hover:not(:disabled):not([aria-disabled='true']) {
  --control-surface: transparent;
  white-space: nowrap;
}
.motion-lab-size__play.ds-button:focus-visible { outline-offset: calc(-1 * var(--focus-width)); }
.motion-lab-size--height { background: var(--surface-control); border-radius: var(--radius-card); }
.motion-lab-size--height p { margin: 0; }
</style>
