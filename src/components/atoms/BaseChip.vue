<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
const props = withDefaults(defineProps<{ removable?: boolean; active?: boolean; disabled?: boolean; label: string; removeLabel?: string; variant?: 'filter' | 'segment' }>(), { variant: 'filter' })
defineEmits<{ select: [] }>()
const isRemove = computed(() => props.removable)
</script>

<template>
  <button class="base-chip" type="button" :class="[`base-chip--${variant}`, { 'base-chip--removable': isRemove, active }]"
          :disabled="disabled" :aria-pressed="isRemove ? undefined : Boolean(active)"
          :aria-label="isRemove ? removeLabel ?? `Убрать ${label}` : undefined" @click="$emit('select')">
    <slot name="leading"/>{{ label }}<AppIcon v-if="isRemove" name="close" size="sm"/>
  </button>
</template>
<style scoped>
.base-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-block-size: var(--size-tap);
  padding: var(--space-2) var(--space-4);
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--surface-control);
  color: var(--text-primary);
  font: var(--type-badge);
  cursor: pointer;
  transition: background-color var(--motion-feedback) var(--motion-easing), color var(--motion-feedback) var(--motion-easing);
}
.base-chip--filter:hover:not(:disabled) { background: var(--surface-control-hover); color: var(--text-on-selected); }
.base-chip--filter[aria-pressed='true'] { background: var(--surface-accent); color: var(--text-on-accent); }
.base-chip--segment:hover:not(:disabled), .base-chip--removable:hover:not(:disabled) { background: var(--border-subtle); color: var(--text-primary); }
.base-chip--segment[aria-pressed='true'] { background: var(--surface-selected); color: var(--text-on-selected); }
.base-chip:focus-visible { outline: var(--focus-width) solid var(--focus-color); outline-offset: var(--space-1); }
.base-chip:disabled { opacity: var(--opacity-disabled); cursor: default; }
</style>
