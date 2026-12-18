<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import AppIcon from '@/components/atoms/AppIcon.vue'

defineProps<{ label: string; title: string; linkLabel: string; to: RouteLocationRaw }>()
</script>

<template>
  <div class="section-intro">
    <div class="section-intro__copy">
      <p class="section-intro__label">{{ label }}</p>
      <p class="section-intro__title">{{ title }}</p>
    </div>
    <RouterLink class="editorial-button section-intro__link" :to="to">
      <span>{{ linkLabel }}</span>
      <AppIcon name="arrow_forward"/>
    </RouterLink>
  </div>
</template>

<style scoped>
.section-intro {
  display: grid;
  align-items: end;
  gap: var(--section-content-gap);
  padding: var(--space-6);
  border-radius: var(--radius-card);
  background: var(--color-surface);
  color: var(--color-ink);
  min-inline-size: 0;
}
.section-intro__copy { display: grid; min-inline-size: 0; gap: var(--space-2); }
.section-intro__label { margin: 0; color: var(--color-muted); font: var(--type-meta); }
.section-intro__title { margin: 0; font: var(--type-reader-heading); overflow-wrap: anywhere; }
.section-intro__link { justify-self: start; max-inline-size: 100%; gap: var(--space-2); }
.section-intro__link > span:first-child { min-inline-size: 0; overflow-wrap: anywhere; }

@media (min-width: 768px) {
  .section-intro { grid-template-columns: minmax(0, 1fr) auto; padding: var(--space-8); }
}
@media (prefers-reduced-motion: reduce) {
  .section-intro__link { transition: none; }
}
</style>
