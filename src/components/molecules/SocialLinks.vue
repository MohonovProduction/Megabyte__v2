<script setup lang="ts">
import SocialIcon, {type SocialNetwork} from '@/components/atoms/SocialIcon.vue'

withDefaults(defineProps<{ variant?: 'header' | 'text'; tone?: 'page' | 'footer' }>(), {variant: 'header', tone: 'page'})
const links: { name: SocialNetwork; href: string; label: string; title: string }[] = [
  {name: 'vk', href: 'https://vk.com/mb.news', label: 'Мегабайт во ВКонтакте', title: 'ВКонтакте'},
  {
    name: 'youtube',
    href: 'https://www.youtube.com/channel/UCegddXXdbb8UqwLtjkjCTxA',
    label: 'Мегабайт на YouTube',
    title: 'YouTube'
  },
  {name: 'telegram', href: 'https://t.me/megabyte_media', label: 'Мегабайт в Telegram', title: 'Telegram'},
]
</script>

<template>
  <template v-for="link in links" :key="link.name">
    <a v-if="variant === 'text'" class="social-text" :class="'social-text--' + tone" :href="link.href">{{ link.title }}</a>
    <a v-else class="social"
       :href="link.href" :aria-label="link.label">
      <SocialIcon :name="link.name"/>
    </a>
  </template>
</template>

<style scoped>
.social-text {
  transition: color var(--motion-ink) var(--motion-easing);
}
.social-text--page:is(:hover, :focus-visible) {
  color: var(--text-accent);
}
.social-text--footer:is(:hover, :focus-visible) {
  color: var(--color-footer-text);
}
</style>
