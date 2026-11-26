<script setup lang="ts">
import FeedSection from '@/components/home/FeedSection.vue'
import HeroSection from '@/components/home/HeroSection.vue'
import PodcastRail from '@/components/home/PodcastRail.vue'
import PublicationCarousel from '@/components/home/PublicationCarousel.vue'
import SectionHeading from '@/components/molecules/SectionHeading.vue'
import StoryCard from '@/components/molecules/StoryCard.vue'

const newspaperSlides = [
  { image: 'https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fpdf_covers%2F391_oblozhka.jpg&w=384&q=72', alt: 'Газета Мегабайт 391' },
  { image: 'https://megabyte-media.storage.yandexcloud.net/images/general/stubs/400x180.png', alt: 'Архив газет Мегабайт' },
]
const magazineSlides = [
  { image: 'https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fpdf_covers%2Fcover_58_na_sai_774_t.jpg&w=384&q=72', alt: 'NewTone 58' },
  { image: 'https://megabyte-media.storage.yandexcloud.net/images/general/stubs/400x180.png', alt: 'Архив журналов NewTone' },
]
const stories = [
  { href: 'https://story.mbradio.ru/waacking', image: 'https://static.tildacdn.com/tila6563-6237-4563-a337-633239333039/-/resize/640x/2_1.png', title: 'Waacking' },
  { href: 'https://story.mbradio.ru/windows_xp', image: 'https://static.tildacdn.com/tild6230-3737-4033-b831-646433646466/-/resize/640x/xp1.png', title: 'Windows XP: 25 лет легенде' },
  { href: 'https://story.mbradio.ru/withoutspecialeffects', image: 'https://static.tildacdn.com/tild3136-6531-4263-b534-313966363834/-/resize/640x/_1.png', title: 'Без спецэффектов' },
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
  <section class="stories container"><SectionHeading title="Большие истории" /><div class="stories__grid"><StoryCard v-for="story in stories" :key="story.href" v-bind="story" /></div></section>
</template>
