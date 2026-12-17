<script setup lang="ts">
import ArchiveSection from '@/components/home/ArchiveSection.vue'
import SeriesCard from '@/components/molecules/SeriesCard.vue'
import { fetchPodcastSeries } from '@/api/content'
</script>
<template>
  <div class="editorial-home">
    <ArchiveSection id="catalog" title="Подкасты" catalog :fetch-page="fetchPodcastSeries" :item-key="item => item.id">
      <template #default="{ item }"><SeriesCard :item="item"/></template>
    </ArchiveSection>
  </div>
</template>
