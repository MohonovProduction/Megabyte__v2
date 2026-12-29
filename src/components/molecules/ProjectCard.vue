<script setup lang="ts">
import {ref, watch} from 'vue'
import type {AboutProject} from '@/content/about'
import DecodedImage from '@/components/atoms/DecodedImage.vue'
import BaseButton from '@/components/atoms/BaseButton.vue'
import AppIcon from '@/components/atoms/AppIcon.vue'

const props = defineProps<{project: AboutProject}>()
const failed = ref(false)
watch(() => props.project.media.src, () => { failed.value = false })
</script>

<template>
  <div class="project-card tw:grid tw:gap-content tw:items-center tw:min-w-0">
    <div class="project-card__media tw:relative tw:aspect-cover-square tw:rounded-pill tw:overflow-hidden tw:bg-skeleton tw:w-full tw:max-w-project-media tw:justify-self-start" aria-hidden="true">
      <DecodedImage v-if="!failed" :src="project.media.src" alt="" loading="lazy"
                    class="tw:block tw:w-full tw:h-full tw:object-cover" @error="failed = true"/>
    </div>
    <div class="tw:grid tw:gap-3 tw:min-w-0 tw:justify-items-start">
      <h3 class="tw:type-card tw:m-0">{{ project.title }}</h3>
      <p class="tw:m-0 tw:text-muted">{{ project.description }}</p>
      <BaseButton v-if="project.href" :href="project.href" :aria-label="'Подробнее: ' + project.title">
        Подробнее <AppIcon name="arrow_outward"/>
      </BaseButton>
    </div>
  </div>
</template>

<style scoped>
@media (min-width: 768px) {
  .project-card {
    grid-template-columns: minmax(0, var(--project-media-size)) minmax(0, 1fr);
  }
}
</style>
