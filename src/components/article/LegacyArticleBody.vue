<script setup lang="ts">
import { h, type VNode } from 'vue'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import {articlePhoto} from '@/utils/responsiveImage'
import {useReaderPhotoTarget} from '@/composables/useReaderPhotoTarget'
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import { jumpToPageTarget } from '@/utils/pageScroll'
import type { LegacyNode } from '@/utils/legacyArticle'

const props = defineProps<{ nodes: LegacyNode[] }>()
const target = useReaderPhotoTarget()

// All element names and values come from the allowlisted presentation tree,
// with no raw HTML or attributes spread into the live DOM.
function render(node: LegacyNode): VNode | string {
  if (typeof node === 'string') return node
  const children = node.children.map(render)
  if (/^h[2-6]$/.test(node.tag) && node.id) {
    return h(AnchorHeading, { id: node.id, as: node.tag, inGutter: true, 'data-align': node.alignment }, {
      default: () => children,
    })
  }
  const attrs = { id: node.id, tabindex: node.id ? -1 : undefined, 'data-align': node.alignment, title: node.title }
  switch (node.tag) {
    case 'a':
      return h('a', { ...attrs, href: node.href, onClick: (event: MouseEvent) => {
        if (!node.href?.startsWith('#') || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
        const destination = document.getElementById(node.href.slice(1))
        if (destination) {
          event.preventDefault()
          jumpToPageTarget(destination)
        }
      } }, children)
    case 'img': {
      const preview = node.src ? articlePhoto(node.src, undefined, target.value) : undefined
      const imageAttrs = { ...attrs, alt: node.alt, width: node.width, height: node.height,
        loading: 'lazy' as const, referrerpolicy: 'no-referrer' as const }
      if (preview && node.src) return h(DecodedImage, { ...imageAttrs, ...preview, fallbackSrc: node.src })
      return h('img', { ...imageAttrs, decoding: 'async', src: node.src })
    }
    case 'td':
    case 'th':
      return h(node.tag, { ...attrs, colspan: node.colspan, rowspan: node.rowspan, scope: node.scope }, children)
    case 'ol':
      return h('ol', { ...attrs, start: node.start }, children)
    case 'table':
      return h('div', { class: 'legacy-table', tabindex: 0, role: 'region', 'aria-label': 'Таблица' }, [
        h('table', attrs, children),
      ])
    case 'blockquote':
      return h('blockquote', { ...attrs, class: 'reader-quote' }, children)
    case 'figure':
      return h('figure', { ...attrs, class: 'reader-figure' }, children)
    case 'br':
    case 'hr':
      return h(node.tag, attrs)
    default:
      return h(node.tag, attrs, children)
  }
}

const LegacyTree = () => props.nodes.map(render)
</script>

<template>
  <div class="reader-prose legacy-prose">
    <LegacyTree/>
  </div>
</template>

<style scoped>
.legacy-prose :deep(:is(div, blockquote, li, dd, td, th) > p + p) { margin-block-start: var(--space-3); }
.legacy-prose :deep(:is(ul, ol, dl)) { margin: 0; padding-inline-start: var(--space-6); }
.legacy-prose :deep(:is(li, dd) + :is(li, dd)) { margin-block-start: var(--space-1); }
.legacy-prose :deep(img) {
  max-inline-size: 100%;
  block-size: auto;
  margin-inline: auto;
  border-radius: var(--radius-small);
}
.legacy-prose :deep(pre) { max-inline-size: 100%; overflow-x: auto; margin: 0; padding: var(--space-3); background: var(--surface-control); border-radius: var(--radius-small); white-space: pre; }
.legacy-prose :deep(hr) { inline-size: 100%; margin: 0; border: 0; border-block-start: var(--border-width) solid var(--border-subtle); }
.legacy-prose :deep(.legacy-table) { max-inline-size: 100%; min-inline-size: 0; overflow-x: auto; }
.legacy-prose :deep(table) { border-collapse: collapse; inline-size: 100%; }
.legacy-prose :deep(:is(th, td)) { border: var(--border-width) solid var(--border-subtle); padding: var(--space-2); text-align: start; vertical-align: top; }
.legacy-prose :deep(th) { background: var(--surface-control); }
.legacy-prose :deep(caption) { font: var(--type-meta); color: var(--text-muted); padding-block-end: var(--space-2); }
</style>
