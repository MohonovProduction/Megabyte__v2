<script setup lang="ts">
import FeedSection from '@/components/home/FeedSection.vue'
import HeroSection from '@/components/home/HeroSection.vue'
</script>

<template>
  <HeroSection />
  <div class="content-grid container">
    <FeedSection />
    <aside class="rail">
      <a class="rail-card rail-card--social" href="https://vk.com/mb.news"><span>Мы во ВКонтакте</span><strong>MB.NEWS</strong></a>
      <RouterLink to="/podcasts" class="rail-card"><div class="rail-title"><strong>Подкасты</strong><span>3 новых</span></div><div class="pod-row"><img src="https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fimages%2Fpodcasts%2Fcovers%2Ffin.png&w=128&q=72" alt="Цифра Будущего" /><span>Цифра Будущего</span><b>▶</b></div><div class="pod-row"><img src="https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fimages%2Fpodcasts%2Fcovers%2Fpismo.jpg&w=128&q=72" alt="Регулярное письмо" /><span>Регулярное письмо</span><b>▶</b></div><div class="pod-row"><img src="https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fimages%2Fpodcasts%2Fcovers%2F2.jpg&w=128&q=72" alt="In my Room" /><span>In my Room</span><b>▶</b></div></RouterLink>
      <RouterLink to="/newspapers/290" class="rail-card cover-card"><div class="rail-title"><strong>Газета</strong></div><img src="https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fpdf_covers%2F391_oblozhka.jpg&w=384&q=72" alt="Газета Мегабайт 391" /></RouterLink>
      <RouterLink to="/newspapers/283" class="rail-card cover-card"><div class="rail-title"><strong>Журнал</strong></div><img src="https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fpdf_covers%2Fcover_58_na_sai_774_t.jpg&w=384&q=72" alt="NewTone 58" /></RouterLink>
    </aside>
  </div>
  <section class="stories container"><div class="section-heading"><h2>Большие истории</h2></div><div class="stories__grid"><a href="https://story.mbradio.ru/waacking"><img src="https://static.tildacdn.com/tila6563-6237-4563-a337-633239333039/-/resize/640x/2_1.png" alt="Waacking" /><h3>Waacking</h3></a><a href="https://story.mbradio.ru/windows_xp"><img src="https://static.tildacdn.com/tild6230-3737-4033-b831-646433646466/-/resize/640x/xp1.png" alt="Windows XP: 25 лет легенде" /><h3>Windows XP: 25 лет легенде</h3></a><a href="https://story.mbradio.ru/withoutspecialeffects"><img src="https://static.tildacdn.com/tild3136-6531-4263-b534-313966363834/-/resize/640x/_1.png" alt="Без спецэффектов" /><h3>Без спецэффектов</h3></a></div></section>
</template>
