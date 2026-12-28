<script setup lang="ts">
import {computed} from 'vue'
import {vControlFeedback} from '@/motion/controlFeedback'
import {vContentResize, type ContentResizeKey} from '@/motion/contentResize'
import {RouterLink, type RouteLocationRaw} from 'vue-router'

defineOptions({inheritAttrs: false})
const props = withDefaults(defineProps<{
  variant?: 'primary' | 'secondary' | 'ghost' | 'quiet' | 'segment'
  size?: 'sm' | 'md' | 'lg' | 'icon'
  type?: 'button' | 'submit' | 'reset'
  to?: RouteLocationRaw
  href?: string
  disabled?: boolean
  busy?: boolean
  softDisabled?: boolean
  motionFeedback?: boolean
  contentResizeKey?: ContentResizeKey
}>(), {variant: 'secondary', size: 'md', type: 'button', disabled: false, busy: false, motionFeedback: true})
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const blocked = computed(() => props.disabled || props.busy || props.softDisabled)
const variants = {
  primary: 'tw:text-on-accent',
  secondary: 'tw:text-primary',
  ghost: 'tw:text-primary',
  quiet: 'tw:text-primary',
  segment: 'tw:text-primary',
}
const sizes = {
  sm: 'tw:min-h-nav-target tw:px-2',
  md: 'tw:min-h-tap tw:px-4',
  lg: 'tw:min-h-tap tw:px-6',
  icon: 'tw:min-h-tap tw:size-tap tw:p-0 tw:flex-none',
}
const classes = computed(() => [
  'ds-button', 'motion-control', { 'motion-control--resize': props.contentResizeKey !== undefined }, `ds-button--${props.variant}`, `ds-button--${props.size}`,
  'tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:no-border tw:rounded-pill tw:type-badge tw:cursor-pointer',
  variants[props.variant], sizes[props.size],
])

function activate(event: MouseEvent, navigate?: (event: MouseEvent) => unknown) {
  if (blocked.value) {
    event.preventDefault()
    return
  }
  emit('click', event)
  if (!event.defaultPrevented) navigate?.(event)
}
</script>

<template>
  <RouterLink v-if="to" :to="to" custom v-slot="{ href: routeHref, navigate }">
    <a v-content-resize="contentResizeKey" v-control-feedback="{ enabled: motionFeedback && variant !== 'segment', blocked: Boolean(blocked) }" v-bind="$attrs" :class="classes" :href="blocked ? undefined : routeHref"
       :role="blocked ? 'link' : undefined" :tabindex="disabled ? -1 : blocked ? 0 : undefined"
       :aria-disabled="blocked || undefined" :aria-busy="busy || undefined" @click="activate($event, navigate)">
      <span class="motion-control__content"><slot/></span>
    </a>
  </RouterLink>
  <a v-else-if="href" v-content-resize="contentResizeKey" v-control-feedback="{ enabled: motionFeedback && variant !== 'segment', blocked: Boolean(blocked) }" v-bind="$attrs" :class="classes" :href="blocked ? undefined : href"
     :role="blocked ? 'link' : undefined" :tabindex="disabled ? -1 : blocked ? 0 : undefined"
     :aria-disabled="blocked || undefined" :aria-busy="busy || undefined" @click="activate($event)">
    <span class="motion-control__content"><slot/></span>
  </a>
  <button v-else v-content-resize="contentResizeKey" v-control-feedback="{ enabled: motionFeedback && variant !== 'segment', blocked: Boolean(blocked) }" v-bind="$attrs" :class="classes" :type="type" :disabled="disabled"
          :aria-disabled="blocked || undefined" :aria-busy="busy || undefined" @click="activate($event)">
    <span class="motion-control__content"><slot/></span>
  </button>
</template>

<style scoped>
.ds-button {
  --control-surface: var(--surface-control);
  transition: color var(--motion-feedback) var(--motion-easing), opacity var(--motion-feedback) var(--motion-easing);
}

.ds-button--primary { --control-surface: var(--surface-accent); }
.ds-button--quiet, .ds-button--ghost { --control-surface: transparent; }

.ds-button--segment[aria-current='page'],
.ds-button--segment[aria-pressed='true'] {
  --control-surface: var(--surface-selected);
  color: var(--text-on-selected);
}

.ds-button:hover:not([aria-disabled='true']):not(:disabled) {
  --control-surface: var(--surface-control-hover);
  color: var(--text-on-selected);
}

.ds-button--primary:hover:not([aria-disabled='true']):not(:disabled) {
  --control-surface: var(--surface-accent-hover);
  color: var(--text-on-accent);
}

.ds-button--quiet:hover:not([aria-disabled='true']):not(:disabled) {
  --control-surface: var(--surface-control);
  color: var(--text-primary);
}

.ds-button:focus-visible {
  outline: var(--focus-width) solid var(--focus-color);
  outline-offset: var(--space-1);
}

.ds-button[aria-disabled='true'], .ds-button:disabled {
  opacity: var(--opacity-disabled);
  cursor: default;
}

.ds-button[aria-busy='true'] {
  cursor: progress;
}
</style>
