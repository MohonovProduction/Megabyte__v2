<script setup lang="ts">
import {useId} from 'vue'
import BaseButton from '@/components/atoms/BaseButton.vue'
import type {RouteLocationRaw} from 'vue-router'

withDefaults(defineProps<{
  title: string;
  caption?: string;
  description?: string;
  backLabel?: string;
  backTo?: RouteLocationRaw;
  variant?: 'editorial' | 'reader';
  embedded?: boolean
}>(), {variant: 'editorial', backTo: '/'})
const titleId = useId()
</script>
<template>
  <div :class="embedded ? undefined : variant === 'reader' ? 'reader-page tw:grid tw:content-start tw:gap-section tw:page-container tw:min-h-reader-min-height tw:mx-auto tw:pt-12 tw:pb-section' : 'editorial-home tw:grid tw:grid-cols-1 tw:gap-section tw:page-container tw:mx-auto tw:pt-8 tw:pb-section'">
    <section class="editorial-section page-status tw:grid tw:gap-content tw:min-w-0 tw:justify-items-start" :class="[embedded ? 'page-status--embedded tw:min-h-0 tw:content-start' : 'tw:min-h-reader-min-height tw:content-center', { 'reader-heading': variant === 'reader' }]" :aria-labelledby="titleId">
      <p v-if="caption" class="editorial-meta tw:m-0 tw:max-w-reader">{{ caption }}</p>
      <h1 :id="titleId" class="tw:m-0 tw:type-display">{{ title }}</h1>
      <p v-if="description" class="tw:m-0 tw:max-w-reader">{{ description }}</p>
      <slot name="action">
        <BaseButton :to="backTo">{{ backLabel ?? 'На главную' }}</BaseButton>
      </slot>
    </section>
  </div>
</template>
