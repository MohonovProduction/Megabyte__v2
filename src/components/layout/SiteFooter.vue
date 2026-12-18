<script setup lang="ts">
import SocialLinks from '@/components/molecules/SocialLinks.vue'
</script>

<template>
  <footer class="footer">
    <div class="container footer__inner">
      <div class="footer__about">
        <p>Мегабайт — это молодёжное СМИ на базе Университета ИТМО. Наша цель — помочь провести студенческие годы познавательно, активно и полезно</p>
        <span>© Мегабайт Медиа, 18+</span>
      </div>
      <div class="footer__links">
        <RouterLink to="/about#contacts">Контакты</RouterLink>
        <nav class="footer__social-links" aria-label="Социальные сети «Мегабайта»">
          <SocialLinks variant="footer" />
        </nav>
      </div>
    </div>
  </footer>
</template>
