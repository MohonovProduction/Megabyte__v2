<script setup lang="ts">
import {stories} from '@/api/mocks/home'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'
</script>

<template>
  <div class="editorial-home stories-page">
    <h1 id="story-selection" class="stories-page__title">Большие истории</h1>
    <section class="editorial-section" aria-labelledby="story-selection">
      <div class="editorial-grid editorial-grid--articles tw:grid tw:grid-cols-articles tw:gap-y-8 tw:gap-x-column tw:items-start">
        <ArchiveCard v-for="story in stories" :key="story.href" :title="story.title" :cover="story.image" :href="story.href"/>
      </div>
    </section>
  </div>
</template>

<style scoped>
.stories-page__title {
  margin: 0;
  font: var(--type-display);
  text-align: center;
  overflow-wrap: anywhere;
}
</style>
