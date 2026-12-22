<script setup lang="ts" generic="T extends { id: string; label: string }">
defineProps<{ id: string; title: string; states: readonly T[] }>()
defineSlots<{ sample(props: { state: T }): unknown }>()
</script>

<template>
  <section class="state-matrix" :aria-labelledby="id">
    <h3 :id="id">{{ title }}</h3>
    <ul class="state-matrix__examples">
      <li v-for="state in states" :key="state.id" class="state-matrix__example">
        <p class="editorial-meta">{{ state.label }}</p>
        <slot name="sample" :state="state"/>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.state-matrix { display: grid; gap: var(--space-3); min-width: 0; }
.state-matrix h3, .state-matrix p { margin: 0; }
.state-matrix__examples {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  gap: var(--column-gap);
  list-style: none;
  padding: 0;
  margin: 0;
}
.state-matrix__example {
  min-width: 0;
  display: grid;
  align-content: start;
  justify-items: start;
  gap: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-small);
  background: var(--color-surface);
}
</style>
