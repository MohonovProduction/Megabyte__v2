<script setup lang="ts">
import BaseButton from '@/components/atoms/BaseButton.vue'
import {useLeavingPresence} from '@/motion/presence'

withDefaults(defineProps<{
  visible: boolean
  placement?: 'normal' | 'player' | 'reader' | 'reader-raised' | 'stack'
  inline?: boolean
}>(), {placement:'normal',inline:false})
defineEmits<{dismiss:[]}>()
const presence = useLeavingPresence()
</script>

<template>
  <Transition name="cookie-notice" appear @before-leave="presence.leave" @before-enter="presence.enter" @after-leave="presence.done" @leave-cancelled="presence.enter">
    <aside v-if="visible" class="cookie-banner tw:flex tw:items-center tw:justify-between tw:gap-3 tw:p-1 tw:rounded-pill tw:bg-control"
           :class="[inline ? 'cookie-banner--inline' : 'cookie-banner--floating', 'cookie-banner--'+placement]" aria-label="Уведомление о куки">
      <p class="cookie-banner__copy tw:my-0 tw:ms-4 tw:break-anywhere">Мы используем <RouterLink class="cookie-banner__link tw:underline" to="/about#official">куки</RouterLink></p>
      <BaseButton class="cookie-banner__ack tw:flex-none" variant="quiet" size="lg" @click="$emit('dismiss')">Ок</BaseButton>
    </aside>
  </Transition>
</template>

<style scoped>
.cookie-banner__copy { font: var(--type-body); }
.cookie-banner .cookie-banner__ack:not(:hover) { --control-surface: var(--color-surface); }
.cookie-banner--inline { position: relative; max-inline-size: 100%; inline-size: fit-content; }
.cookie-banner--floating {
  --cookie-floor: var(--space-8);
  position: fixed;
  z-index: var(--layer-cookie);
  inset-inline-end: max(var(--space-8), env(safe-area-inset-right));
  inset-block-end: max(var(--cookie-floor), calc(env(safe-area-inset-bottom) + var(--space-3)));
  max-inline-size: calc(100% - 2 * var(--space-8));
}
.cookie-banner--floating.cookie-banner--player { --cookie-floor: var(--player-viewport-space); }
.cookie-banner--floating.cookie-banner--reader { --cookie-floor: var(--reader-hotbar-viewport-space); }
.cookie-banner--floating.cookie-banner--stack { --cookie-floor: var(--panel-stack-viewport-space); }
@media (max-width: 800px) {
  .cookie-banner--floating {
    --cookie-menu-floor: calc(var(--player-edge) + var(--size-tap) + var(--space-3) * 2);
    --cookie-floor: var(--cookie-menu-floor);
    inset-inline: max(var(--page-gutter), env(safe-area-inset-left)) max(var(--page-gutter), env(safe-area-inset-right));
    max-inline-size: none;
  }
  .cookie-banner--floating.cookie-banner--player { --cookie-floor: max(var(--cookie-menu-floor), var(--player-viewport-space)); }
  .cookie-banner--floating.cookie-banner--reader { --cookie-floor: max(var(--cookie-menu-floor), var(--reader-hotbar-viewport-space)); }
  .cookie-banner--floating.cookie-banner--reader-raised { --cookie-floor: calc(var(--reader-hotbar-viewport-space) + var(--size-tap) + var(--space-6)); }
  .cookie-banner--floating.cookie-banner--stack { --cookie-floor: max(var(--cookie-menu-floor), var(--panel-stack-viewport-space)); }
}
@media (prefers-reduced-motion: no-preference) {
  .cookie-notice-enter-active { transition: opacity var(--motion-spatial-list) var(--motion-easing), translate var(--motion-spatial-list) var(--motion-easing); }
  .cookie-notice-leave-active { pointer-events: none; transition: opacity var(--motion-spatial-exit) var(--motion-symmetric), translate var(--motion-spatial-exit) var(--motion-symmetric); }
  .cookie-notice-enter-from, .cookie-notice-leave-to { opacity:0; translate: 0 var(--motion-spatial-offset); }
}
</style>
