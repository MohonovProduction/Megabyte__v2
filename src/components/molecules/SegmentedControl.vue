<script setup lang="ts" generic="T extends string | number | boolean">
import BaseChip from '@/components/atoms/BaseChip.vue'
import IconButton from '@/components/atoms/IconButton.vue'

type Segment = { value: T; label: string; disabled?: boolean }
type IconSegment = Segment & { icon: string }
const props = defineProps<{ label: string } & (
  { variant?: 'text'; options: Segment[] } |
  { variant: 'icons'; options: IconSegment[] }
)>()
const model = defineModel<T>({required: true})

function navigateIcons(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const key = event.key
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return
  const group = event.currentTarget as HTMLElement
  const buttons = [...group.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
  const current = buttons.findIndex(button => button === event.target)
  if (current < 0) return

  // Arrow keys belong to the focused toggle group rather than its enclosing viewer.
  event.preventDefault()
  event.stopPropagation()
  const next = key === 'Home' ? 0 : key === 'End' ? buttons.length - 1
    : (current + (key === 'ArrowLeft' ? -1 : 1) + buttons.length) % buttons.length
  buttons[next]?.focus({ preventScroll: true })
  buttons[next]?.click()
}
</script>
<template>
  <div v-if="props.variant === 'icons'" class="segmented-control segmented-control--icons tw:inline-flex tw:items-center tw:gap-1 tw:p-1 tw:rounded-pill tw:bg-control"
       role="group" :aria-label="props.label" @keydown="navigateIcons">
    <IconButton v-for="option in props.options" :key="String(option.value)" variant="segment"
                :icon="option.icon" :label="option.label" :title="option.label" :pressed="model === option.value"
                :disabled="option.disabled" @click="model = option.value"/>
  </div>
  <div v-else class="segmented-control switches tw:flex tw:flex-wrap tw:items-center tw:gap-2" role="group" :aria-label="props.label">
    <BaseChip v-for="option in props.options" :key="String(option.value)" variant="segment" :label="option.label"
              :active="model === option.value" :disabled="option.disabled" @select="model = option.value"/>
  </div>
</template>

<style scoped>
/* Match the text segment's neutral hover without making two options look selected. */
.segmented-control--icons :deep(.ds-button--segment:hover:not(:disabled):not([aria-pressed='true'])) {
  background: var(--border-subtle);
  color: var(--text-primary);
}
</style>
