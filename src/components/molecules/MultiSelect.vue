<script setup lang="ts">
import AvatarImage from '@/components/atoms/AvatarImage.vue'
import {computed, ref} from 'vue'
import type {FilterOption} from '@/utils/catalog'
import FilterPopover from './FilterPopover.vue'
import SearchInput from './SearchInput.vue'
import AppIcon from '../atoms/AppIcon.vue'

const props = defineProps<{
  label: string;
  icon: string;
  options: FilterOption[];
  people?: boolean;
  unavailable?: string
}>()
const selected = defineModel<string[]>({required: true})
const search = ref('')
const choices = computed(() => props.options.filter(item =>
    item.name.toLocaleLowerCase('ru').includes(search.value.trim().toLocaleLowerCase('ru'))
).sort((a, b) => a.name.localeCompare(b.name, 'ru')))

function toggle(id: string) {
  selected.value = selected.value.includes(id) ? selected.value.filter(key => key !== id) : [...selected.value, id]
}
</script>
<template>
  <FilterPopover :label="label" :icon="icon" :unavailable="unavailable">
    <SearchInput v-model="search" :label="people ? 'Поиск по авторам' : 'Поиск по тегам'"/>
    <div class="options tw:mt-2 tw:overflow-auto tw:overscroll-contain" role="group" :aria-label="label">
      <button class="tw:w-full tw:flex tw:items-center tw:min-h-tap tw:gap-2 tw:p-2 tw:type-meta tw:text-left tw:text-primary tw:bg-transparent tw:no-border tw:rounded-small tw:cursor-pointer tw:aria-pressed:bg-control" v-for="item in choices" :key="item.id" type="button" :aria-pressed="selected.includes(item.id)" @click="toggle(item.id)">
        <AvatarImage v-if="people" :src="item.avatar" size="option"/>
        <span class="option-label tw:flex-1">{{ item.name }}</span>
        <AppIcon name="check" class="option-check" :class="selected.includes(item.id) ? 'tw:opacity-100' : 'tw:opacity-0'"/>
      </button>
      <p v-if="!choices.length" class="editorial-meta">Ничего не найдено</p>
    </div>
  </FilterPopover>
</template>
<style scoped>
.options {
  max-height: min(40dvh, calc(var(--space-20) * 4))
}

button {
  transition: background var(--motion-feedback) var(--motion-easing)
}

.option-check { transition: opacity var(--motion-content-swap) var(--motion-easing); }

button:hover {
  background: var(--surface-control)
}
</style>
