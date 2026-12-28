<script setup lang="ts">
import {nextTick, onMounted, onUnmounted, ref, useId, watch} from 'vue'
import {useMeasuredHeight} from '@/motion/measuredHeight'
import {useLeavingPresence} from '@/motion/presence'
import BaseButton from '../atoms/BaseButton.vue'
import ControlContent from '../atoms/ControlContent.vue'
import AppIcon from '../atoms/AppIcon.vue'

const props = defineProps<{ label: string; icon: string; unavailable?: string }>()
const root = ref<HTMLElement>()
const flow = ref<HTMLElement>()
const height = useMeasuredHeight(flow, 'panel')
const presence = useLeavingPresence()
const panelId = useId()
const reasonId = useId()
const open = ref(false)
watch(open, async (_, __, onCleanup) => {
  const from = height.capture()
  let stale = false
  onCleanup(() => { stale = true })
  await nextTick()
  if (!stale) height.play(from)
})
watch(() => props.unavailable, unavailable => {
  if (unavailable) open.value = false
})

function close() {
  open.value = false
  root.value?.querySelector<HTMLButtonElement>('[data-filter-trigger]')?.focus({preventScroll: true})
}

function onEscape(event: KeyboardEvent) {
  if (!open.value) return
  event.preventDefault()
  event.stopPropagation()
  close()
}

function outside(event: Event) {
  if (!root.value?.contains(event.target as Node)) open.value = false
}

onMounted(() => {
  document.addEventListener('pointerdown', outside)
  document.addEventListener('focusin', outside)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', outside)
  document.removeEventListener('focusin', outside)
})
</script>
<template>
  <div ref="root" class="filter-pop tw:relative tw:min-w-0" @keydown.esc="onEscape">
    <div class="switches">
      <BaseButton data-filter-trigger class="filter-trigger" :disabled="Boolean(unavailable)"
                  :aria-label="label" :content-resize-key="label" :aria-describedby="unavailable ? reasonId : undefined"
                  :aria-expanded="unavailable ? undefined : open" :aria-controls="open ? panelId : undefined" @click="open = !open">
        <ControlContent :state="label">
          <AppIcon :name="icon"/>
          {{ label }}
          <AppIcon name="expand_more"/>
        </ControlContent>
      </BaseButton>
    </div>
    <p v-if="unavailable" :id="reasonId" class="editorial-meta filter-unavailable">{{ unavailable }}</p>
    <div ref="flow" class="filter-panel-flow">
      <Transition name="filter" @before-enter="presence.enter" @before-leave="presence.leave"
                  @after-leave="presence.done" @leave-cancelled="presence.enter">
        <div v-if="open && !unavailable" :id="panelId" class="filter-panel tw:w-full tw:bg-paper tw:p-4 tw:rounded-card tw:shadow-floating-panel" data-lenis-prevent>
          <slot :close="close"/>
        </div>
      </Transition>
    </div>
  </div>
</template>
<style scoped>
.switches {
  margin: 0
}

.switches button {
  width: 100%;
  justify-content: center;
  gap: var(--space-2)
}

.filter-unavailable {
  margin-block: var(--space-1) 0;
}

button.filter-trigger[aria-expanded=true] {
  --control-surface: var(--surface-selected);
  color: var(--text-on-selected)
}

.filter-panel-flow { display: contents; }

.filter-panel {
  position: absolute;
  inset-block-start: calc(100% + var(--space-2));
  z-index: 5;
  min-width: calc(var(--space-20) * 4);
  left: 50%;
  translate: -50%;
}

.filter-pop:first-child .filter-panel {
  left: 0;
  translate: none
}

.filter-pop:last-child .filter-panel {
  left: auto;
  right: 0;
  translate: none
}

.filter-enter-active, .filter-leave-active {
  transition: opacity var(--motion-spatial-exit) var(--motion-easing),
    transform var(--motion-spatial-list) var(--motion-easing)
}

.filter-leave-active { pointer-events: none; }

.filter-enter-from, .filter-leave-to {
  opacity: 0;
  transform: translateY(calc(-1 * var(--space-2)))
}

@media (width < 768px) {
  .filter-panel-flow { display: flow-root; position: relative; }
  .filter-panel {
    position: relative;
    inset: auto;
    translate: none;
    min-width: 0;
    box-shadow: none;
    padding: var(--space-2);
    margin-top: var(--space-2)
  }
  .filter-panel-flow > .filter-leave-active {
    position: absolute;
    inset: 0 0 auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .filter-panel {
    transition: none
  }
}
</style>