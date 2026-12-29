<script setup lang="ts">
import AvatarImage from '@/components/atoms/AvatarImage.vue'
import type {Author} from '@/types/article'

withDefaults(defineProps<{ author?: Author; as?: 'h1' | 'h3' }>(), {as: 'h1'})
</script>

<template>
  <header class="author-heading tw:flex tw:flex-col tw:items-center tw:justify-center tw:gap-column tw:min-w-0 tw:content:flex-row tw:content:items-start" :aria-hidden="!author || undefined">
    <AvatarImage v-if="author" :src="author.avatar" size="profile" class="author-heading__avatar"/>
    <span v-else class="author-heading__avatar editorial-shimmer tw:w-author-avatar tw:aspect-cover-square tw:rounded-card tw:flex-none"/>
    <div v-if="author" class="author-heading__copy tw:grid tw:gap-1 tw:min-w-0 tw:text-center tw:content:text-left">
      <component :is="as" class="author-heading__name tw:m-0 tw:type-section tw:break-anywhere">{{ author.name }}</component>
      <p v-if="author.role" class="author-heading__role tw:m-0 tw:type-body tw:text-muted">{{ author.role }}</p>
      <p v-if="author.description" class="author-heading__bio tw:m-0 tw:mt-3 tw:max-w-reader tw:type-reader tw:break-anywhere">{{ author.description }}</p>
      <ul v-if="author.socials.length" class="author-heading__socials tw:flex tw:flex-wrap tw:justify-center tw:gap-y-2 tw:gap-x-column tw:list-none tw:p-0 tw:m-0 tw:mt-3 tw:content:justify-start">
        <li v-for="social in author.socials" :key="social.href" class="tw:min-w-0 tw:break-anywhere">
          <a class="reader-link" :href="social.href">{{ social.label }}</a>
        </li>
      </ul>
    </div>
    <div v-else class="author-heading__copy author-heading__placeholder tw:grid tw:gap-1 tw:min-w-0">
      <div class="author-heading__placeholder-name tw:grid tw:items-center tw:type-section"><span class="editorial-skeleton__line"/></div>
      <div class="author-heading__placeholder-role tw:grid tw:items-center tw:type-body"><span class="editorial-skeleton__line editorial-skeleton__line--short"/></div>
    </div>
  </header>
</template>

<style scoped>
.author-heading__name { font: var(--type-section); text-wrap: balance; }
.author-heading__bio { white-space: pre-line; }
.author-heading__copy { inline-size: min(100%, var(--author-content-width)); }
.author-heading__placeholder-name, .author-heading__placeholder-role { min-block-size: 1lh; }
.author-heading__placeholder .editorial-skeleton__line--short { justify-self: center; }
@media (min-width: 768px) {
  .author-heading__copy { min-block-size: var(--author-avatar-size); align-content: center; }
  .author-heading__placeholder .editorial-skeleton__line--short { justify-self: start; }
}
</style>
