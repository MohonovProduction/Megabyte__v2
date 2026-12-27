<script setup lang="ts">
import {computed} from 'vue'
import {useRoute} from 'vue-router'
import BaseButton from '@/components/atoms/BaseButton.vue'
import MotionSwap from '@/components/atoms/MotionSwap.vue'
import PaperSection from '@/components/home/PaperSection.vue'
import {paperCatalogPath} from '@/utils/paperRoutes'

const route = useRoute()
const magazine = computed(() => route.meta.paperType === 'newton')
</script>
<template>
  <div class="editorial-home print-catalog tw:grid tw:grid-cols-1 tw:page-container tw:mx-auto tw:pt-8 tw:pb-section tw:gap-section">
    <header>
      <h1 class="editorial-section__heading">На бумаге</h1>
      <nav class="switches" aria-label="Тип издания">
        <BaseButton variant="segment" :to="paperCatalogPath('newspaper')" :aria-current="!magazine ? 'page' : undefined">Газета</BaseButton>
        <BaseButton variant="segment" :to="paperCatalogPath('newton')" :aria-current="magazine ? 'page' : undefined">NewTone</BaseButton>
      </nav>
    </header>
    <MotionSwap :state="magazine">
      <PaperSection v-if="magazine" key="magazine" id="magazine" title="Журнал NewTone" type="newton"/>
      <PaperSection v-else key="newspapers" id="newspapers" title="Газета" type="newspaper"/>
    </MotionSwap>
  </div>
</template>

<style scoped>
.print-catalog :deep(.editorial-section__heading) {
  justify-self: center;
  max-inline-size: 100%;
  text-align: center;
  text-wrap: balance;
}

.switches {
  justify-content: center;
}
</style>
