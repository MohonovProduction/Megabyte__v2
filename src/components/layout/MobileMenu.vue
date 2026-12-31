<script setup lang="ts">
import {useSurfaceReveal} from '@/motion/surfaceReveal'
import ControlContent from '@/components/atoms/ControlContent.vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import {useId, ref} from 'vue'

export interface MobileNavLink {
  label: string;
  to?: string;
  href?: string
}

defineProps<{ open: boolean; links: MobileNavLink[] }>()
const reveal = useSurfaceReveal({direction:'up',menu:true})
const emit = defineEmits<{ toggle: []; close: [] }>()
const menuId = useId()
const trigger = ref<HTMLButtonElement>()

const revealGenerations = new WeakMap<Element, symbol>()

function beginReveal(element: Element) {
  reveal.prepareEnter(element)
  revealGenerations.set(element, Symbol())
  element.setAttribute('data-menu-revealing', '')
}

async function endReveal(element: Element) {
  const generation = revealGenerations.get(element)
  // The surface can settle before the final link has finished revealing.
  const pending = element.getAnimations({subtree:true}).filter(animation =>
    (animation as CSSAnimation).animationName === 'mobile-menu-item-reveal')
  await Promise.allSettled(pending.map(animation => animation.finished))
  if (revealGenerations.get(element) === generation) element.removeAttribute('data-menu-revealing')
}

function closeMenu() {
  emit('close');
  trigger.value?.focus({preventScroll: true})
}
</script>

<template>
  <Transition :css="false" @before-enter="beginReveal" @enter="reveal.enter" @enter-cancelled="reveal.cancelEnter"
              @before-leave="reveal.prepareLeave" @leave="reveal.leave" @after-enter="endReveal" @after-leave="reveal.afterLeave" @leave-cancelled="reveal.cancelLeave">
    <nav v-if="open" :id="menuId" class="mobile-menu" @keydown.esc.prevent="closeMenu" aria-label="Мобильная навигация">
      <template v-for="(link, index) in links" :key="link.label">
        <a v-if="link.href" :href="link.href" :style="{ '--mobile-menu-link-index': index }" @click="$emit('close')">{{ link.label }}</a>
        <RouterLink v-else :to="link.to!" :style="{ '--mobile-menu-link-index': index }" @click="$emit('close')">{{ link.label }}</RouterLink>
      </template>
    </nav>
  </Transition>
  <button ref="trigger" class="mobile-menu-button" :aria-controls="open ? menuId : undefined" @keydown.esc.prevent="closeMenu" type="button" :aria-expanded="open" :aria-label="open ? 'Закрыть меню' : 'Открыть меню'" @click="$emit('toggle')">
    <ControlContent :state="open"><AppIcon :name="open ? 'close' : 'menu'" size="lg"/></ControlContent>
  </button>
</template>
