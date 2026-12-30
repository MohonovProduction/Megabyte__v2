<script setup lang="ts">
import AvatarImage from '@/components/atoms/AvatarImage.vue'
import {computed, onMounted, onUnmounted, ref} from 'vue'
import type {CatalogFilters, FilterOption} from '@/utils/catalog'
import {contentCompactQuery} from '@/utils/breakpoints'
import SearchInput from './SearchInput.vue'
import MultiSelect from './MultiSelect.vue'
import BottomSheet from './BottomSheet.vue'
import DatePicker from './DatePicker.vue'
import SegmentedControl from './SegmentedControl.vue'
import BaseChip from '../atoms/BaseChip.vue'
import BaseButton from '../atoms/BaseButton.vue'
import AppIcon from '../atoms/AppIcon.vue'

const props = defineProps<{ authors: FilterOption[]; tags?: FilterOption[] }>()
const filters = defineModel<CatalogFilters>({required: true})
const media = window.matchMedia(contentCompactQuery)
const mobile = ref(media.matches)
const sheet = ref('')
const opener = ref<HTMLElement>()
const sheetPanel = ref<InstanceType<typeof BottomSheet>>()

function showSheet(label: string, event: MouseEvent) {
  opener.value = event.currentTarget as HTMLElement
  if (sheet.value === label) sheetPanel.value?.open(opener.value)
  else sheet.value = label
}

function resize() {
  mobile.value = media.matches
  sheet.value = ''
}

onMounted(() => media.addEventListener('change', resize))
onUnmounted(() => media.removeEventListener('change', resize))
const people = computed(() => props.authors.filter(a => filters.value.authors.includes(a.id)))
const selectedTags = computed(() => props.tags?.filter(tag => filters.value.tags.includes(tag.id)) ?? [])
</script>

<template>
  <div class="catalog-controls">
    <div v-if="mobile" class="switches tools">
      <BaseButton aria-haspopup="dialog" @click="showSheet('Фильтрация', $event)">
        <AppIcon name="tune"/>
        Фильтрация
      </BaseButton>
      <BaseButton aria-haspopup="dialog" @click="showSheet('Сортировка', $event)">
        <AppIcon name="sort"/>
        Сортировка
      </BaseButton>
    </div>
    <component :is="mobile ? BottomSheet : 'div'" v-if="!mobile || sheet" :class="mobile ? 'catalog-sheet' : 'catalog-wide tw:grid tw:grid-cols-page tw:gap-x-column tw:gap-y-4 tw:items-start'" ref="sheetPanel" :key="mobile ? sheet : 'desktop'" :label="sheet" :opener="mobile ? opener : undefined" @close="sheet = ''">
      <div v-if="!mobile || sheet === 'Фильтрация'" class="fields tw:grid tw:gap-4 tw:min-w-0" :class="{ 'tw:content:contents': !mobile }">
        <SearchInput class="tw:content:col-span-6 tw:content:col-start-2 tw:content:row-start-1 tw:wide:col-start-4 tw:min-w-0" v-model="filters.query" label="Поиск по статьям"/>
        <div class="selectors tw:grid tw:grid-cols-1 tw:gap-2 tw:content:col-span-6 tw:content:col-start-2 tw:content:row-start-2 tw:wide:col-start-4 tw:content:grid-cols-3 tw:content:gap-x-2 tw:min-w-0">
          <MultiSelect v-model="filters.authors" :options="authors" label="Авторы" icon="person" people/>
          <DatePicker v-model="filters.day"/>
          <MultiSelect v-model="filters.tags" :options="tags ?? []" label="Теги" icon="tag"
                       :unavailable="tags === undefined ? 'Фильтр по тегам пока недоступен' : undefined"/>
        </div>
        <div v-if="people.length" class="switches chosen people tw:content:col-span-6 tw:content:col-start-2 tw:wide:col-start-4 tw:min-w-0">
          <BaseChip v-for="person in people" :key="person.id" removable compact-leading :label="person.name" :remove-label="'Убрать автора ' + person.name"
                    @select="filters.authors = filters.authors.filter(id => id !== person.id)">
            <template #leading>
              <AvatarImage :src="person.avatar" size="chip"/>
            </template>
          </BaseChip>
        </div>
        <div v-if="selectedTags.length" class="switches chosen tw:content:col-span-6 tw:content:col-start-2 tw:wide:col-start-4 tw:min-w-0">
          <BaseChip v-for="tag in selectedTags" :key="tag.id" removable :label="tag.name" :remove-label="'Убрать тег ' + tag.name"
                    @select="filters.tags = filters.tags.filter(id => id !== tag.id)"/>
        </div>
      </div>
      <SegmentedControl v-if="!mobile || sheet === 'Сортировка'" v-model="filters.oldest" class="order tw:w-fit tw:max-w-full tw:content:col-span-full tw:content:justify-self-end tw:wide:col-span-3 tw:wide:col-start-10 tw:wide:row-start-2"
                        variant="icons" label="Сортировка статей" :options="[{value:false,label:'Сначала новые',icon:'arrow_downward'},{value:true,label:'Сначала старые',icon:'arrow_upward'}]"/>
    </component>
  </div>
</template>
<style scoped>
.chosen, .tools {
  margin: 0;
}
.chosen button {
  max-inline-size: 100%;
}
.tools button {
  flex: 1;
  padding-inline: var(--space-2);
}
.people {
  align-items: flex-start;
}

@media (width < 768px) {
  .order { margin-inline: auto; }
}
</style>
