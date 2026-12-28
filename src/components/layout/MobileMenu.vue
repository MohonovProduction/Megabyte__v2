<script setup lang="ts">
import {useLeavingPresence} from '@/motion/presence'
import ControlContent from '@/components/atoms/ControlContent.vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import {useId, ref} from 'vue'

export interface MobileNavLink {
  label: string;
  icon: string;
  to?: string;
  href?: string
}

defineProps<{ open: boolean; links: MobileNavLink[] }>()
const presence = useLeavingPresence()
const emit = defineEmits<{ toggle: []; close: [] }>()
const menuId = useId()
const trigger = ref<HTMLButtonElement>()

function closeMenu() {
  emit('close');
  trigger.value?.focus({preventScroll: true})
}
</script>

<template>
  <Transition name="mobile-menu" @before-leave="presence.leave" @before-enter="presence.enter" @after-leave="presence.done" @leave-cancelled="presence.enter">
    <nav v-if="open" :id="menuId" class="mobile-menu" @keydown.esc.prevent="closeMenu" aria-label="Мобильная навигация">
      <template v-for="link in links" :key="link.label">
        <a v-if="link.href" :href="link.href" @click="$emit('close')">
          <AppIcon :name="link.icon"/>
          {{ link.label }}</a>
        <RouterLink v-else :to="link.to!" @click="$emit('close')">
          <AppIcon :name="link.icon"/>
          {{ link.label }}
        </RouterLink>
      </template>
    </nav>
  </Transition>
  <button ref="trigger" class="mobile-menu-button" :aria-controls="open ? menuId : undefined" @keydown.esc.prevent="closeMenu" type="button" :aria-expanded="open" :aria-label="open ? 'Закрыть меню' : 'Открыть меню'" @click="$emit('toggle')">
    <ControlContent :state="open"><AppIcon :name="open ? 'close' : 'menu'" size="lg"/></ControlContent>
  </button>
</template>
