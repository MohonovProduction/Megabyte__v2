<script setup lang="ts">
import { fetchStories } from '@/api/mocks/home'
import ArchiveSection from '@/components/home/ArchiveSection.vue'
import FeedSection from '@/components/home/FeedSection.vue'
import HeroSection from '@/components/home/HeroSection.vue'
import PaperSection from '@/components/home/PaperSection.vue'
import PodcastRail from '@/components/home/PodcastRail.vue'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'

</script>

<template>
  <div class="editorial-home">
    <HeroSection />
    <FeedSection />
    <PaperSection id="newspapers" title="Газета" type="newspaper" />
    <PaperSection id="magazine" title="Журнал NewTone" type="newton" />
    <PodcastRail />
    <ArchiveSection id="stories" title="Большие истории" :fetch-page="fetchStories" :item-key="(item) => item.href">
      <template #default="{ item }">
        <ArchiveCard :title="item.title" :cover="item.image" :href="item.href" />
      </template>
    </ArchiveSection>
  </div>
</template>
