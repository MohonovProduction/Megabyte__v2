<script setup lang="ts">
import BaseButton from '@/components/atoms/BaseButton.vue'
import {useSurfaceReveal} from '@/motion/surfaceReveal'
import {useCookiePanelClearance} from '@/composables/useCookiePanelClearance'
import {ref, toRef} from 'vue'

const props = withDefaults(defineProps<{
  visible: boolean
  stack?: HTMLElement
  inline?: boolean
}>(), {inline:false})
defineEmits<{dismiss:[]}>()
// Above a live player/reader, approach from the free side so the local
// entrance never sweeps through the painted controls. The 4px crest remains
// within the existing 8px clearance. A solo notice rises from the bottom.
function direction() {
  const stack=props.stack??(!props.inline?document.querySelector('.floating-panel-stack'):null)
  return stack?.classList.contains('floating-panel-stack--has-player')||stack?.classList.contains('floating-panel-stack--reader-visible')?'down':'up'
}
const reveal=useSurfaceReveal({direction,anticipatedExit:true})
const banner = ref<HTMLElement>()
useCookiePanelClearance(banner, toRef(props, 'stack'), toRef(props, 'visible'))
</script>

<template>
  <Transition :css="false" appear @before-enter="reveal.prepareEnter" @enter="reveal.enter" @enter-cancelled="reveal.cancelEnter"
              @before-leave="reveal.prepareLeave" @leave="reveal.leave" @leave-cancelled="reveal.cancelLeave" @after-leave="reveal.afterLeave">
    <aside v-if="visible" ref="banner" class="cookie-banner tw:flex tw:items-center tw:justify-between tw:gap-3 tw:p-1 tw:rounded-pill tw:bg-control"
           :class="inline ? 'cookie-banner--inline' : 'cookie-banner--floating'" aria-label="Уведомление о куки">
      <p class="cookie-banner__copy tw:my-0 tw:ms-4 tw:break-anywhere">Мы используем <RouterLink class="cookie-banner__link tw:underline" to="/legal#cookie-policy-title">куки</RouterLink></p>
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
  inset-inline: max(var(--page-gutter), env(safe-area-inset-left), env(safe-area-inset-right));
  margin-inline: auto;
  inline-size: fit-content;
  max-inline-size: calc(100% - 2 * max(var(--page-gutter), env(safe-area-inset-left), env(safe-area-inset-right)));
  --cookie-base: max(var(--cookie-floor), calc(env(safe-area-inset-bottom) + var(--space-3)));
  --cookie-player-lift: calc(max(0px, var(--cookie-player-target, 0px) - var(--cookie-base)) * var(--cookie-player-progress, 0));
  inset-block-end: max(calc(var(--cookie-base) + var(--cookie-player-lift)), var(--cookie-panel-floor, 0px), var(--cookie-reveal-floor, 0px), var(--cookie-reader-floor, 0px), calc(var(--cookie-base) + var(--cookie-reader-lift, 0px)));
}
/* During a native player reveal, use the same progress sample as the
   translated panel, rather than a potentially stale measured frame. */
.floating-panel-root[data-player-reveal-motion] .cookie-banner--floating {
  --cookie-player-lift: calc(max(0px, var(--cookie-player-target, 0px) - var(--cookie-base)) * clamp(0, var(--player-reveal-progress), 1));
  --cookie-reveal-floor: calc(var(--cookie-player-target, 0px) - max(calc(-1 * var(--motion-surface-reveal-max-overshoot) * var(--cookie-player-scale, 1)), calc(var(--cookie-player-travel, 0px) * (1 - var(--player-reveal-progress)))));
}
.floating-panel-root[data-reader-reveal-motion] .cookie-banner--floating {
  --cookie-reader-lift: calc(max(0px, var(--cookie-reader-target, 0px) - var(--cookie-base)) * clamp(0, var(--reader-reveal-progress), 1));
  --cookie-reader-floor: calc(var(--cookie-reader-target, 0px) - max(calc(-1 * var(--motion-surface-reveal-max-overshoot) * var(--cookie-reader-scale, 1)), calc(var(--cookie-reader-travel, 0px) * (1 - var(--reader-reveal-progress)))));
}
@media (max-width: 800px) {
  .cookie-banner--floating {
    --cookie-floor: var(--player-edge);
    --cookie-base: var(--player-edge);
    min-block-size: var(--mobile-floating-control-size);
    /* Keep the compact notice centered unless its right edge intersects
       the physical menu lane. Only its x position moves; y stays shared. */
    inset-inline-start: 50%;
    inset-inline-end: auto;
    inline-size: max-content;
    margin-inline: 0;
    max-inline-size: calc(100% - max(var(--page-gutter), env(safe-area-inset-left)) - var(--player-menu-clearance));
    translate: min(-50%, calc(50vw - var(--player-menu-clearance) - 100%)) 0;
    gap: var(--space-2);
  }
  .cookie-banner--floating .cookie-banner__copy { margin-inline-start: var(--space-2); }
  .cookie-banner--floating .cookie-banner__ack { padding-inline: var(--space-4);
  }
}
</style>
