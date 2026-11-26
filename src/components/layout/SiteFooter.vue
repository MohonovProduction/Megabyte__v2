<script setup lang="ts">
import SocialLinks from '@/components/molecules/SocialLinks.vue'
</script>

<template>
  <footer class="footer">
    <div class="container footer__inner">
      <span>© Мегабайт Медиа, 18+</span>
      <div class="footer__links">
        <RouterLink to="/about">Контакты</RouterLink>
        <SocialLinks variant="footer" />
      </div>
    </div>
  </footer>
</template>
