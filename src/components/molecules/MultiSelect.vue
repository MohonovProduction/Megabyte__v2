<script setup lang="ts">
import { computed, ref } from 'vue'
import type { FilterOption } from '@/utils/catalog'
import FilterPopover from './FilterPopover.vue'
import SearchInput from './SearchInput.vue'
import AppIcon from '../atoms/AppIcon.vue'
const props = defineProps<{ label: string; icon: string; options: FilterOption[]; people?: boolean }>()
const selected = defineModel<string[]>({ required: true })
const search = ref('')
const choices = computed(() => props.options.filter(item =>
  item.name.toLocaleLowerCase('ru').includes(search.value.trim().toLocaleLowerCase('ru'))
).sort((a,b) => a.name.localeCompare(b.name, 'ru')))
function toggle(id: string) {
  selected.value = selected.value.includes(id) ? selected.value.filter(key => key !== id) : [...selected.value, id]
}
</script>
<template>
  <FilterPopover :label="label" :icon="icon">
    <SearchInput v-model="search" :label="people ? 'Поиск по авторам' : 'Поиск по тегам'"/>
    <div class="options" role="group" :aria-label="label">
      <button v-for="item in choices" :key="item.id" type="button" :aria-pressed="selected.includes(item.id)" @click="toggle(item.id)">
        <img v-if="people && item.avatar" :src="item.avatar" loading="lazy" alt=""/>
        <AppIcon v-else-if="people" name="person"/>
        <span>{{ item.name }}</span><AppIcon v-if="selected.includes(item.id)" name="check"/>
      </button>
      <p v-if="!choices.length" class="editorial-meta">Ничего не найдено</p>
    </div>
  </FilterPopover>
</template>
<style scoped>
.options { margin-top:var(--space-2); max-height:min(40dvh,calc(var(--space-20) * 4)); overflow:auto; overscroll-behavior:contain }
button { width:100%; display:flex; align-items:center; min-height:var(--size-tap); gap:var(--space-2); padding:var(--space-2); font:var(--type-meta); text-align:left; color:var(--color-ink); background:transparent; border:none; border-radius:var(--radius-small); cursor:pointer; transition:background var(--motion-feedback) }
button:hover,button[aria-pressed=true] { background:var(--color-cover-placeholder) }
button span:nth-last-child(2):not(.app-icon) { flex:1 }
img { width:var(--space-8); height:var(--space-8); border-radius:50%; object-fit:cover }
</style>
