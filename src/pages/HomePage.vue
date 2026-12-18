<script setup lang="ts">
import {fetchStories} from '@/api/mocks/home'
import ArchiveSection from '@/components/home/ArchiveSection.vue'
import FeedSection from '@/components/home/FeedSection.vue'
import HeroSection from '@/components/home/HeroSection.vue'
import PaperSection from '@/components/home/PaperSection.vue'
import PodcastRail from '@/components/home/PodcastRail.vue'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'
import SectionIntro from '@/components/layout/SectionIntro.vue'

</script>

<template>
  <div class="editorial-home">
    <HeroSection/>
    <FeedSection/>
    <div class="editorial-home__format">
      <SectionIntro label="Газета" title="Студенческая жизнь на бумаге" link-label="К выпускам газеты"
                    :to="{ name: 'newspapers', query: { type: 'newspaper' } }"/>
      <PaperSection id="newspapers" title="Газета" type="newspaper"/>
    </div>
    <div class="editorial-home__format">
      <SectionIntro label="Журнал NewTone" title="О науке и технологиях" link-label="К выпускам NewTone"
                    :to="{ name: 'newspapers', query: { type: 'newton' } }"/>
      <PaperSection id="magazine" title="Журнал NewTone" type="newton"/>
    </div>
    <div class="editorial-home__format">
      <SectionIntro label="Подкасты" title="Разговоры в наушниках" link-label="К подкастам" :to="{ name: 'podcasts' }"/>
      <PodcastRail/>
    </div>
    <ArchiveSection id="stories" title="Большие истории" :fetch-page="fetchStories" :item-key="(item) => item.href">
      <template #default="{ item }">
        <ArchiveCard :title="item.title" :cover="item.image" :href="item.href"/>
      </template>
    </ArchiveSection>
  </div>
</template>

<style scoped>
.editorial-home__format { display: grid; min-inline-size: 0; gap: var(--heading-gap); }
</style>
