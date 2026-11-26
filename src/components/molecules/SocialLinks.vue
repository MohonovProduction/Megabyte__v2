<script setup lang="ts">
import SocialIcon, { type SocialNetwork } from '@/components/atoms/SocialIcon.vue'

withDefaults(defineProps<{ variant?: 'header' | 'footer' }>(), { variant: 'header' })
const links: { name: SocialNetwork; href: string; label: string }[] = [
  { name: 'vk', href: 'https://vk.com/mb.news', label: 'Мегабайт во ВКонтакте' },
  { name: 'youtube', href: 'https://www.youtube.com/channel/UCegddXXdbb8UqwLtjkjCTxA', label: 'Мегабайт на YouTube' },
  { name: 'telegram', href: 'https://t.me/megabyte_media', label: 'Мегабайт в Telegram' },
]
</script>

<template>
  <a v-for="link in links" :key="link.name" :class="[variant === 'header' ? 'circle-link social' : 'footer__social', `social--${link.name}`]" :href="link.href" :aria-label="link.label"><SocialIcon :name="link.name" /></a>
</template>
