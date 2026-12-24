<script setup lang="ts">
import { onMounted, onUnmounted, shallowRef } from 'vue'

const groups = [
  { title: 'Палитра', preview: 'color', names: [
    '--color-background', '--color-surface', '--color-ink', '--color-muted', '--color-line',
    '--color-accent', '--color-accent-hover', '--color-cover-placeholder', '--color-music',
    '--color-footer-surface', '--color-footer-text', '--color-footer-muted',
  ] },
  { title: 'Типографика', preview: 'type', names: [
    '--font-primary', '--font-heading', '--type-display', '--type-section', '--type-card', '--type-compact',
    '--type-body', '--type-meta', '--type-badge', '--type-reader', '--type-reader-heading',
  ] },
  { title: 'Сетка и отступы', preview: 'none', names: [
    '--page-columns', '--catalog-columns', '--catalog-page-size', '--archive-columns', '--article-columns', '--podcast-columns',
    '--container-max', '--page-gutter', '--home-container-max', '--home-gutter', '--column-gap', '--section-gap', '--heading-gap',
    '--home-section-gap', '--featured-block-gap', '--home-heading-gap', '--section-content-gap', '--pagination-spacing', '--pagination-gap-width',
  ] },
  { title: 'Интервалы', preview: 'size', names: [
    '--space-1', '--space-2', '--space-3', '--space-4', '--space-5',
    '--space-6', '--space-8', '--space-10', '--space-12', '--space-16', '--space-20', '--space-24',
  ] },
  { title: 'Обложки и размеры', preview: 'none', names: [
    '--cover-square', '--cover-landscape', '--paper-cover-frame', '--paired-cover-frame', '--size-tap', '--episode-cover', '--series-cover-max',
    '--compact-cover', '--reader-measure', '--reader-cover-width', '--reader-cover-min-height',
    '--header-height', '--header-top', '--reader-photo-max-height', '--reader-cover-scrim', '--reader-gallery-height', '--reader-min-height',
    '--author-avatar-size', '--author-content-min', '--skeleton-line', '--skeleton-secondary-line',
  ] },
  { title: 'Скругления и тени', preview: 'none', names: [
    '--radius-card', '--radius-small', '--radius-pill', '--shadow-card', '--shadow-paper', '--shadow-header',
  ] },
  { title: 'Движение и фокус', preview: 'none', names: [
    '--motion-feedback', '--motion-list', '--motion-pagination', '--motion-pagination-easing', '--motion-panel', '--motion-flip',
    '--motion-list-offset', '--motion-easing', '--motion-symmetric', '--motion-player-enter', '--motion-player-leave',
    '--skeleton-duration', '--focus-width', '--cover-tilt-angle', '--cover-tilt-depth',
  ] },
] as const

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
              :style="{ fontFamily: 'var(' + name + ')', fontWeight: name === '--font-heading' ? 700 : 400 }">Мегабайт / NewTone</dd>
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
  border: 1px solid var(--color-line);
  border-radius: var(--radius-small);
}
.ruler {
  display: block;
  max-inline-size: 100%;
  block-size: var(--space-2);
  background: var(--color-accent);
}
</style>
