<script setup lang="ts">
import AppIcon from '@/components/atoms/AppIcon.vue'

export interface MobileNavLink { label: string; icon: string; to?: string; href?: string }
defineProps<{ open: boolean; links: MobileNavLink[] }>()
defineEmits<{ toggle: []; close: [] }>()
</script>

<template>
  <Transition name="mobile-menu">
    <nav v-if="open" class="mobile-menu" aria-label="Мобильная навигация">
      <template v-for="link in links" :key="link.label">
        <a v-if="link.href" :href="link.href" @click="$emit('close')"><AppIcon :name="link.icon" />{{ link.label }}</a>
        <RouterLink v-else :to="link.to!" @click="$emit('close')"><AppIcon :name="link.icon" />{{ link.label }}</RouterLink>
      </template>
    </nav>
  </Transition>
  <button class="mobile-menu-button" type="button" :aria-expanded="open" :aria-label="open ? 'Закрыть меню' : 'Открыть меню'" @click="$emit('toggle')">
    <AppIcon :name="open ? 'close' : 'menu'" :size="26" />
  </button>
</template>
