<script setup lang="ts">
import FeedSection from '@/components/home/FeedSection.vue'
import HeroSection from '@/components/home/HeroSection.vue'
import PodcastRail from '@/components/home/PodcastRail.vue'
import PublicationCarousel from '@/components/home/PublicationCarousel.vue'

const newspaperSlides = [
  { image: 'https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fpdf_covers%2F391_oblozhka.jpg&w=384&q=72', alt: 'Газета Мегабайт 391' },
  { image: 'https://megabyte-media.storage.yandexcloud.net/images/general/stubs/400x180.png', alt: 'Архив газет Мегабайт' },
]
const magazineSlides = [
  { image: 'https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fpdf_covers%2Fcover_58_na_sai_774_t.jpg&w=384&q=72', alt: 'NewTone 58' },
  { image: 'https://megabyte-media.storage.yandexcloud.net/images/general/stubs/400x180.png', alt: 'Архив журналов NewTone' },
]
</script>

<template>
  <HeroSection />
  <div class="content-grid container">
    <FeedSection />
    <aside class="rail">
      <a class="rail-card rail-card--social" href="https://vk.com/mb.news"><span>Мы во ВКонтакте</span><strong>MB.NEWS</strong></a>
      <PodcastRail />
      <PublicationCarousel title="Газеты" archive-to="/newspapers?type=newspaper" :slides="newspaperSlides" />
      <PublicationCarousel title="Журналы" archive-to="/newspapers?type=magazine" :slides="magazineSlides" />
    </aside>
  </div>
  <section class="stories container"><div class="section-heading"><h2>Большие истории</h2></div><div class="stories__grid"><a href="https://story.mbradio.ru/waacking"><img src="https://static.tildacdn.com/tila6563-6237-4563-a337-633239333039/-/resize/640x/2_1.png" alt="Waacking" /><h3>Waacking</h3></a><a href="https://story.mbradio.ru/windows_xp"><img src="https://static.tildacdn.com/tild6230-3737-4033-b831-646433646466/-/resize/640x/xp1.png" alt="Windows XP: 25 лет легенде" /><h3>Windows XP: 25 лет легенде</h3></a><a href="https://story.mbradio.ru/withoutspecialeffects"><img src="https://static.tildacdn.com/tild3136-6531-4263-b534-313966363834/-/resize/640x/_1.png" alt="Без спецэффектов" /><h3>Без спецэффектов</h3></a></div></section>
</template>
