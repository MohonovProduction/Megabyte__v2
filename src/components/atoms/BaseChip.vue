<script setup lang="ts">
import {computed} from 'vue'
import {vControlFeedback} from '@/motion/controlFeedback'
import AppIcon from './AppIcon.vue'

const props = withDefaults(defineProps<{
  removable?: boolean;
  compactLeading?: boolean;
  active?: boolean;
  disabled?: boolean;
  label: string;
  removeLabel?: string;
  variant?: 'filter' | 'segment'
}>(), {variant: 'filter'})
defineEmits<{ select: [] }>()
const isRemove = computed(() => props.removable)
</script>

<template>
  <button v-control-feedback="{ enabled: variant !== 'segment', blocked: Boolean(disabled) }" class="base-chip motion-control tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:min-h-tap tw:py-2 tw:no-border tw:rounded-pill tw:text-primary tw:type-badge tw:cursor-pointer" type="button" :class="[compactLeading ? 'tw:ps-2 tw:pe-4' : 'tw:px-4', `base-chip--${variant}`, { 'base-chip--removable': isRemove, active }]"
          :disabled="disabled" :aria-pressed="isRemove ? undefined : Boolean(active)"
          :aria-label="isRemove ? removeLabel ?? `Убрать ${label}` : undefined" @click="$emit('select')">
    <span class="motion-control__content">
      <slot name="leading"/>
      <span class="tw:min-w-0 tw:break-anywhere">{{ label }}</span>
      <AppIcon v-if="isRemove" name="close" size="sm"/>
    </span>
  </button>
</template>
<style scoped>
.base-chip {
  --control-surface: var(--surface-control);
  transition: color var(--motion-feedback) var(--motion-easing), opacity var(--motion-feedback) var(--motion-easing);
}

.base-chip--filter:hover:not(:disabled) {
  --control-surface: var(--surface-control-hover);
  color: var(--text-on-selected);
}

.base-chip--filter[aria-pressed='true'] {
  --control-surface: var(--surface-accent);
  color: var(--text-on-accent);
}

.base-chip--segment:hover:not(:disabled), .base-chip--removable:hover:not(:disabled) {
  --control-surface: var(--border-subtle);
  color: var(--text-primary);
}

.base-chip--segment[aria-pressed='true'] {
  --control-surface: var(--surface-selected);
  color: var(--text-on-selected);
}

.base-chip:focus-visible {
  outline: var(--focus-width) solid var(--focus-color);
  outline-offset: var(--space-1);
}

.base-chip:disabled {
  opacity: var(--opacity-disabled);
  cursor: default;
}
</style>
