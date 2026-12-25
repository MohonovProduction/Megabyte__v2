<script setup lang="ts">
import BaseButton from '@/components/atoms/BaseButton.vue'
import {fetchStories} from '@/api/mocks/home'
import ArchiveSection from '@/components/home/ArchiveSection.vue'
import FeedSection from '@/components/home/FeedSection.vue'
import {useRoute} from 'vue-router'
import HeroSectionTabs from '@/components/home/HeroSectionTabs.vue'
import HeroSection from '@/components/home/HeroSection.vue'
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import {useHomePapers} from '@/composables/useHomePapers'
import PodcastRail from '@/components/home/PodcastRail.vue'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'
import LatestReleaseHero, {type ReleaseHeroStage} from '@/components/layout/LatestReleaseHero.vue'

const route = useRoute()
const {papers, retryPaper} = useHomePapers()
const formats = [
  {type: 'newspaper', id: 'newspapers', label: 'Газета «Мегабайт»', catalog: 'К выпускам газеты'},
  {type: 'newton', id: 'magazine', label: 'Журнал NewTone', catalog: 'К выпускам NewTone'},
] as const

function issueRoute(type: 'newspaper' | 'newton', index: number) {
  return {name: 'newspaper', params: {id: papers[type].releases[index].id}}
}

function paperStatus(type: 'newspaper' | 'newton'): ReleaseHeroStage {
  const {releases, loading, error} = papers[type]
  return releases.length ? 'ready' : loading ? 'loading' : error ? 'error' : 'empty'
}
</script>

<template>
  <div class="editorial-home editorial-home--front">
    <HeroSection v-if="route.query.hero === 'old'" :papers="papers" @retry-paper="retryPaper"/>
    <HeroSectionTabs v-else/>
    <FeedSection/>
    <section class="editorial-section" aria-labelledby="print-title">
      <AnchorHeading id="print-title" class="editorial-section__heading">На бумаге</AnchorHeading>
      <div class="print-grid">
        <div v-for="format in formats" :id="format.id" :key="format.type">
          <LatestReleaseHero :id="format.id" :format="format.type" :label="format.label"
                             :cover-to="index => issueRoute(format.type, index)"
                             :releases="papers[format.type].releases" :status="paperStatus(format.type)"
                             :catalog-label="format.catalog" :catalog-to="{ name: 'newspapers', query: { type: format.type } }">
            <template #action="{ index }">
              <BaseButton
                          :to="issueRoute(format.type, index)" variant="primary">Читать
                выпуск
              </BaseButton>
            </template>
          </LatestReleaseHero>
        </div>
      </div>
    </section>
    <PodcastRail/>
    <ArchiveSection id="stories" class="stories" title="Большие истории" :fetch-page="fetchStories" :item-key="(item) => item.href">
      <template #default="{ item }">
        <ArchiveCard :title="item.title" :cover="item.image" :href="item.href"/>
      </template>
    </ArchiveSection>
  </div>
</template>

<style scoped>
.print-grid {
  --release-art-width: calc(var(--space-24) * 6);
  display: grid;
  gap: var(--heading-gap) var(--column-gap);
  grid-template-columns: minmax(0, 1fr);
}

@media (min-width: 768px) {
  .stories {
    --article-columns: 3;
  }
}
</style>
