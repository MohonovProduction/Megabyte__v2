<script setup lang="ts">
import { componentRegistry, registryStates } from './componentRegistry'
const componentCount = componentRegistry.reduce((count, group) => count + group.rows.length, 0)
</script>

<template>
  <section id="registry" class="registry" aria-labelledby="registry-title" tabindex="-1">
    <div>
      <h2 id="registry-title">Реестр компонентов</h2>
      <p class="editorial-meta">{{ componentCount }} компонентов из src/components. Ссылки ведут к живым примерам. Маршрутные и совместимые блоки проверяются отдельно.</p>
    </div>
    <div v-for="group in componentRegistry" :key="group.id" class="registry__group">
      <h3>{{ group.title }}</h3>
      <ul class="registry__list">
        <li v-for="row in group.rows" :key="row.name" class="registry__row">
          <div class="registry__name">
            <a v-if="row.anchor" :href="'#' + row.anchor"><code>{{ row.name }}</code></a>
            <code v-else>{{ row.name }}</code>
            <span class="editorial-meta">{{ registryStates[row.state] }}</span>
          </div>
          <p>{{ row.detail }}</p>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.registry { display: grid; min-inline-size: 0; gap: var(--section-content-gap); scroll-margin-block-start: var(--space-6); }
.registry :is(h2,h3,p) { margin: 0; }
.registry h2 { font: var(--type-reader-heading); margin-block-end: var(--space-2); }
.registry__group { display: grid; gap: var(--space-3); min-inline-size: 0; }
.registry__list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.registry__row {
  display: grid;
  align-content: start;
  gap: var(--space-2);
  min-inline-size: 0;
  padding: var(--space-3);
  background: var(--color-surface);
  border-radius: var(--radius-small);
  overflow-wrap: anywhere;
}
.registry__name { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--space-1) var(--space-3); }
.registry a { color: var(--color-accent); text-decoration: underline; }
</style>
