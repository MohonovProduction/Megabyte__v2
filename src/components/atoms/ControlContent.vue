<script setup lang="ts">
// Only used within a control that supplies its accessible name separately.
// Entering and outgoing layers are presentation-only, never two controls.
defineProps<{ state: string | number | boolean }>()
</script>

<template>
  <span class="control-content" aria-hidden="true">
    <Transition name="control-content">
      <span :key="String(state)" class="control-content__value"><slot/></span>
    </Transition>
  </span>
</template>

<style scoped>
.control-content {
  display: inline-flex;
  position: relative;
  min-inline-size: 0;
  align-items: center;
  justify-content: center;
  gap: inherit;
}
.control-content__value {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: inherit;
  min-inline-size: 0;
}
.control-content-enter-active, .control-content-leave-active {
  transition: opacity var(--motion-content-swap) var(--motion-easing);
}
.control-content-leave-active {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.control-content-enter-from, .control-content-leave-to { opacity: 0; }
</style>
