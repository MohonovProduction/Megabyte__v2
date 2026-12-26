<script setup lang="ts">
import {animateHeight} from '@/utils/motion'
import {nextTick, ref, watch} from 'vue'

const props = defineProps<{ state: string | number | boolean }>()
const frame = ref<HTMLElement>()

// Both panels stay mounted when named slots are used, preserving playback and pagination.
watch(() => props.state, async (_, __, onCleanup) => {
  const host = frame.value
  if (!host || !host.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const from = host.getBoundingClientRect().height
  let stale = false
  onCleanup(() => {
    stale = true
  })
  await nextTick()
  if (!stale) animateHeight(host, from, '--motion-panel')
})
</script>

<template>
  <div ref="frame" class="motion-swap">
    <template v-if="$slots.alternate">
      <Transition name="panel-swap">
        <div v-show="!state" :inert="!!state">
          <slot/>
        </div>
      </Transition>
      <Transition name="panel-swap">
        <div v-show="state" :inert="!state">
          <slot name="alternate"/>
        </div>
      </Transition>
    </template>
    <Transition v-else name="panel-swap">
      <slot/>
    </Transition>
  </div>
</template>
