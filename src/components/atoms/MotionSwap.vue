<script setup lang="ts">
import {useMeasuredHeight} from '@/motion/measuredHeight'
import {useLeavingPresence} from '@/motion/presence'
import {nextTick, ref, watch} from 'vue'

const props = defineProps<{ state: string | number | boolean }>()
const frame = ref<HTMLElement>()
const height = useMeasuredHeight(frame, 'panel')
const presence = useLeavingPresence()

// Both panels stay mounted when named slots are used, preserving playback and pagination.
watch(() => props.state, async (_, __, onCleanup) => {
  const from = height.capture()
  let stale = false
  onCleanup(() => { stale = true })
  await nextTick()
  if (!stale) height.play(from)
})
</script>

<template>
  <div ref="frame" class="motion-swap">
    <template v-if="$slots.alternate">
      <Transition name="panel-swap">
        <div v-show="!state" :inert="!!state" :aria-hidden="!!state || undefined">
          <slot/>
        </div>
      </Transition>
      <Transition name="panel-swap">
        <div v-show="state" :inert="!state" :aria-hidden="!state || undefined">
          <slot name="alternate"/>
        </div>
      </Transition>
    </template>
    <Transition v-else name="panel-swap" @before-enter="presence.enter" @before-leave="presence.leave"
                @after-leave="presence.done" @leave-cancelled="presence.enter">
      <slot/>
    </Transition>
  </div>
</template>
