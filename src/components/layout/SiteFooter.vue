<script setup lang="ts">
import SocialIcon from '@/components/ui/SocialIcon.vue'
</script>

<template>
  <footer class="footer">
    <div class="container footer__inner">
      <span>© Мегабайт Медиа, 18+</span>
      <div class="footer__links">
        <RouterLink to="/about">Контакты</RouterLink>
        <a class="footer__social social--vk" href="https://vk.com/mb.news" aria-label="Мегабайт во ВКонтакте"><SocialIcon name="vk" /></a>
        <a class="footer__social social--youtube" href="https://www.youtube.com/channel/UCegddXXdbb8UqwLtjkjCTxA" aria-label="Мегабайт на YouTube"><SocialIcon name="youtube" /></a>
        <a class="footer__social social--telegram" href="https://t.me/megabyte_media" aria-label="Мегабайт в Telegram"><SocialIcon name="telegram" /></a>
      </div>
    </div>
  </footer>
</template>
