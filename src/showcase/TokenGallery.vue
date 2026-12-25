<script setup lang="ts">
import { onMounted, onUnmounted, shallowRef } from 'vue'

// The files are the source of truth; a new central token appears automatically.
const styles = import.meta.glob('/src/assets/styles/tokens*.css', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const names = [...new Set(Object.values(styles).flatMap(style => [...style.matchAll(/(--[\w-]+)\s*:/g)].map(match => match[1])))].sort()
const definitions = [
  { title: 'Палитра и семантические поверхности', preview: 'color', matches: /^(--color-|--text-|--surface-|--overlay-|--focus-color$|--border-subtle$)/ },
  { title: 'Типографика', preview: 'type', matches: /^(--font-|--type-)/ },
  { title: 'Интервалы', preview: 'size', matches: /^--space-/ },
  { title: 'Сетка и раскладка', preview: 'none', matches: /(?:columns|container|max|gutter|gap|pagination|spacing)/ },
  { title: 'Движение и фокус', preview: 'none', matches: /^(--motion-|--focus-|--cover-tilt-|--skeleton-duration)/ },
  { title: 'Скругления и тени', preview: 'none', matches: /^(--radius-|--shadow-)/ },
  { title: 'Компонентные роли и размеры', preview: 'none', matches: /.*/ },
]
const groups = definitions.map((group, index) => ({
  ...group,
  names: names.filter(name => group.matches.test(name) && !definitions.slice(0,index).some(previous => previous.matches.test(name))),
})).filter(group => group.names.length)

const computedTokens = shallowRef<Record<string, string>>({})
function readTokens() {
  const style = getComputedStyle(document.documentElement)
  computedTokens.value = Object.fromEntries(
    groups.flatMap(group => group.names.map(name => [name, style.getPropertyValue(name).trim()])),
  )
}
onMounted(() => {
  readTokens()
  window.addEventListener('resize', readTokens, { passive: true })
})
onUnmounted(() => window.removeEventListener('resize', readTokens))
</script>

<template>
  <div class="token-gallery">
    <section v-for="group in groups" :key="group.title" class="token-gallery__group">
      <h3>{{ group.title }}</h3>
      <dl class="token-gallery__items">
        <div v-for="name in group.names" :key="name" class="token-gallery__item" :data-token="name">
          <dt><code>{{ name }}</code></dt>
          <dd><code>{{ computedTokens[name] || '—' }}</code></dd>
          <dd v-if="group.preview === 'color'" aria-hidden="true">
            <span class="swatch" :style="{ backgroundColor: 'var(' + name + ')' }"/>
          </dd>
          <dd v-else-if="group.preview === 'type' && name.startsWith('--font-')" aria-hidden="true"
              :style="{ fontFamily: 'var(' + name + ')', fontWeight: name === '--font-heading' ? 700 : 400 }">{{ name === '--font-icon' ? 'search' : 'Мегабайт / NewTone' }}</dd>
          <dd v-else-if="group.preview === 'type'" aria-hidden="true"
              :style="{ font: 'var(' + name + ')' }">Аа</dd>
          <dd v-else-if="group.preview === 'size'" aria-hidden="true">
            <span class="ruler" :style="{ inlineSize: 'var(' + name + ')' }"/>
          </dd>
        </div>
      </dl>
    </section>
  </div>
</template>

<style scoped>
.token-gallery, .token-gallery__group { display: grid; gap: var(--section-content-gap); }
.token-gallery h3, .token-gallery dd { margin: 0; }
.token-gallery__items {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr));
  gap: var(--space-2);
  margin: 0;
}
.token-gallery__item {
  display: grid;
  align-content: start;
  gap: var(--space-2);
  min-width: 0;
  padding: var(--space-3);
  background: var(--color-surface);
  border-radius: var(--radius-small);
  overflow-wrap: anywhere;
}
.token-gallery__item dd { color: var(--color-muted); }
.swatch {
  display: block;
  block-size: var(--space-6);
  border: var(--border-width) solid var(--border-subtle);
  border-radius: var(--radius-small);
}
.ruler {
  display: block;
  max-inline-size: 100%;
  block-size: var(--space-2);
  background: var(--color-accent);
}
</style>
