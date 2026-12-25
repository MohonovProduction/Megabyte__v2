<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  variant?: 'primary' | 'secondary' | 'ghost' | 'quiet' | 'segment'
  size?: 'sm' | 'md' | 'lg'
  type?: 'button' | 'submit' | 'reset'
  to?: RouteLocationRaw
  href?: string
  disabled?: boolean
  busy?: boolean
  softDisabled?: boolean
}>(), { variant: 'secondary', size: 'md', type: 'button', disabled: false, busy: false })
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const blocked = computed(() => props.disabled || props.busy || props.softDisabled)
const classes = computed(() => ['ds-button', `ds-button--${props.variant}`, `ds-button--${props.size}`])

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
    <a v-bind="$attrs" :class="classes" :href="blocked ? undefined : routeHref"
       :role="blocked ? 'link' : undefined" :tabindex="disabled ? -1 : blocked ? 0 : undefined"
       :aria-disabled="blocked || undefined" :aria-busy="busy || undefined" @click="activate($event, navigate)"><slot/></a>
  </RouterLink>
  <a v-else-if="href" v-bind="$attrs" :class="classes" :href="blocked ? undefined : href"
     :role="blocked ? 'link' : undefined" :tabindex="disabled ? -1 : blocked ? 0 : undefined"
     :aria-disabled="blocked || undefined" :aria-busy="busy || undefined" @click="activate($event)"><slot/></a>
  <button v-else v-bind="$attrs" :class="classes" :type="type" :disabled="disabled"
          :aria-disabled="blocked || undefined" :aria-busy="busy || undefined" @click="activate($event)"><slot/></button>
</template>

<style scoped>
.ds-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-block-size: var(--size-tap);
  padding-inline: var(--space-4);
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--surface-control);
  color: var(--text-primary);
  font: var(--type-badge);
  cursor: pointer;
  transition: background var(--motion-feedback) var(--motion-easing), color var(--motion-feedback) var(--motion-easing);
}
.ds-button--sm { min-block-size: var(--header-nav-target); padding-inline: var(--space-2); }
.ds-button--lg { padding-inline: var(--space-6); }
.ds-button--primary { background: var(--surface-accent); color: var(--text-on-accent); }
.ds-button--ghost, .ds-button--quiet { background: transparent; }
.ds-button--segment { gap: var(--space-2); }
.ds-button--segment[aria-current='page'] { background: var(--surface-selected); color: var(--text-on-selected); }
.ds-button:hover:not([aria-disabled='true']):not(:disabled) { background: var(--surface-control-hover); color: var(--text-on-selected); }
.ds-button--primary:hover:not([aria-disabled='true']):not(:disabled) { background: var(--surface-accent-hover); color: var(--text-on-accent); }
.ds-button--quiet:hover:not([aria-disabled='true']):not(:disabled) { background: var(--surface-control); color: var(--text-primary); }
.ds-button:focus-visible { outline: var(--focus-width) solid var(--focus-color); outline-offset: var(--space-1); }
.ds-button[aria-disabled='true'], .ds-button:disabled { opacity: var(--opacity-disabled); cursor: default; }
.ds-button[aria-busy='true'] { cursor: progress; }
</style>
