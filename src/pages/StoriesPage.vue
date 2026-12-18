<script setup lang="ts">
import AnchorHeading from '@/components/molecules/AnchorHeading.vue'
import { stories } from '@/api/mocks/home'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'
</script>

<template>
  <div class="editorial-home stories-page">
    <h1 class="stories-page__title">Большие истории</h1>
    <section class="editorial-section" aria-labelledby="story-selection">
      <AnchorHeading id="story-selection" class="editorial-subsection__heading">Подборка спецпроектов</AnchorHeading>
      <div class="editorial-grid editorial-grid--articles">
        <ArchiveCard v-for="story in stories" :key="story.href" :title="story.title" :cover="story.image" :href="story.href"/>
      </div>
    </section>
  </div>
</template>

<style scoped>
.stories-page__title {
  margin: 0;
  font: var(--type-display);
  overflow-wrap: anywhere;
}
</style>
