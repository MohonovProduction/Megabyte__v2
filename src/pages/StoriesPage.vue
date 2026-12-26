<script setup lang="ts">
import {stories} from '@/api/mocks/home'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'
</script>

<template>
  <div class="editorial-home stories-page tw:grid tw:grid-cols-1 tw:page-container tw:mx-auto tw:pt-8 tw:pb-section tw:gap-section">
    <h1 id="story-selection" class="stories-page__title tw:m-0 tw:type-display tw:text-center tw:break-anywhere">Большие истории</h1>
    <section class="editorial-section tw:grid tw:gap-content tw:min-w-0" aria-labelledby="story-selection">
      <div class="editorial-grid editorial-grid--articles tw:grid tw:grid-cols-articles tw:gap-y-8 tw:gap-x-column tw:items-start">
        <ArchiveCard v-for="story in stories" :key="story.href" :title="story.title" :cover="story.image" :href="story.href"/>
      </div>
    </section>
  </div>
</template>
