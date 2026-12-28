<script setup lang="ts">
import { computed, onMounted, onScopeDispose, ref, watch } from 'vue'
import { hover, motion, press } from 'motion-v'
import BaseButton from '@/components/atoms/BaseButton.vue'
import { controlScale, controlTransition, type ControlPhase } from '@/motion/presets'
import type { MotionTokens } from '@/motion/tokens'

const props = withDefaults(defineProps<{
  tokens: MotionTokens
  reduced: boolean
  preciseHover: boolean
  variant?: 'primary' | 'secondary'
  size?: 'md' | 'icon'
  label?: string
  disabled?: boolean
  busy?: boolean
}>(), { variant: 'secondary', size: 'md' })
const emit = defineEmits<{ click: [] }>()
const host = ref<HTMLElement>()
const hovered = ref(false)
const pressed = ref(false)
const phase = ref<ControlPhase>('idle')
const blocked = computed(() => Boolean(props.disabled || props.busy))
const scale = computed(() => controlScale(props.tokens, hovered.value, pressed.value, blocked.value, props.reduced))
const transition = computed(() => controlTransition(props.tokens, phase.value, props.reduced || blocked.value))
const release = () => {
  pressed.value = false
  phase.value = 'release'
}
const reset = () => {
  hovered.value = false
  release()
}
let teardown: (() => void) | undefined
onMounted(() => {
  const button = host.value?.querySelector('button')
  if (!button) return
  const stopHover = hover(button, () => {
    if (props.preciseHover && !blocked.value && !props.reduced) {
      hovered.value = true
      phase.value = 'hover'
    }
    return reset
  })
  const stopPress = press(button, () => {
    if (!blocked.value && !props.reduced) {
      pressed.value = true
      phase.value = 'press'
    }
    return release
  })
  // Native Space activation stays native; just mirror the visual press cycle.
  const keydown = (event: KeyboardEvent) => {
    if (event.key === ' ' && !event.repeat && !blocked.value && !props.reduced) {
      pressed.value = true
      phase.value = 'press'
    }
  }
  const keyup = (event: KeyboardEvent) => {
    if (event.key === ' ') release()
  }
  button.addEventListener('keydown', keydown)
  button.addEventListener('keyup', keyup)
  button.addEventListener('blur', release)
  teardown = () => {
    stopHover()
    stopPress()
    button.removeEventListener('keydown', keydown)
    button.removeEventListener('keyup', keyup)
    button.removeEventListener('blur', release)
  }
})
watch([blocked, () => props.reduced, () => props.preciseHover], reset)
onScopeDispose(() => teardown?.())
</script>

<template>
  <div ref="host" class="tw:inline-flex tw:flex-none">
    <BaseButton class="motion-lab-control" :class="'motion-lab-control--' + variant"
                :motion-feedback="false" :variant="variant" :size="size" :aria-label="label"
                :disabled="disabled" :busy="busy" @click="emit('click')">
      <motion.span class="motion-lab-control__surface"
                   :class="[size === 'icon' ? 'tw:size-tap tw:p-0' : 'tw:min-h-tap tw:px-4', variant === 'primary' ? 'tw:bg-accent' : 'tw:bg-control']"
                   :initial="false" :animate="{ scale }" :transition="transition">
        <slot/>
      </motion.span>
    </BaseButton>
  </div>
</template>

<style scoped>
/* Only the visual child moves. The actual shared BaseButton owns focus, native
   semantics, click, layout size and the stationary hit target. */
.motion-lab-control.ds-button,
.motion-lab-control.ds-button:is(:hover, :focus-visible, :active, :disabled, [aria-disabled='true']),
.motion-lab-control.ds-button:hover:not([aria-disabled='true']):not(:disabled),
.motion-lab-control.ds-button.ds-button--primary:hover:not([aria-disabled='true']):not(:disabled) {
  background: transparent;
  padding: 0;
  --control-surface: transparent;
  transition: none;
}
.motion-lab-control__surface {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  border-radius: var(--radius-pill);
  color: var(--text-primary);
  transition: background-color var(--motion-feedback) var(--motion-easing), color var(--motion-feedback) var(--motion-easing);
  pointer-events: none;
}
.motion-lab-control--primary .motion-lab-control__surface {
  color: var(--text-on-accent);
}
@media (hover: hover) and (pointer: fine) {
  .motion-lab-control:hover:not(:disabled):not([aria-disabled='true']) .motion-lab-control__surface {
    background: var(--surface-control-hover);
    color: var(--text-on-selected);
  }
  .motion-lab-control--primary:hover:not(:disabled):not([aria-disabled='true']) .motion-lab-control__surface {
    background: var(--surface-accent-hover);
    color: var(--text-on-accent);
  }
}
</style>
