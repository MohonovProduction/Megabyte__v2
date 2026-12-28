<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import FilterPopover from './FilterPopover.vue'
import IconButton from '../atoms/IconButton.vue'
import BaseButton from '../atoms/BaseButton.vue'
import {calendarDays} from '@/utils/catalog'

const day = defineModel<string>({required: true})
const month = ref(new Date())
watch(day, value => {
  if (value) month.value = new Date(value + 'T12:00:00')
}, {immediate: true})
const days = computed(() => calendarDays(month.value.getFullYear(), month.value.getMonth()))

function shift(delta: number) {
  month.value = new Date(month.value.getFullYear(), month.value.getMonth() + delta, 1)
}
</script>
<template>
  <FilterPopover :label="day ? day.split('-').reverse().join('.') : 'Дата'" icon="calendar_month" v-slot="{ close }">
    <div class="month tw:flex tw:items-center tw:justify-between tw:type-badge">
      <IconButton variant="quiet" icon="chevron_left" label="Предыдущий месяц" @click="shift(-1)"/>
      <span aria-live="polite">{{ month.toLocaleDateString('ru', {month: 'long', year: 'numeric'}) }}</span>
      <IconButton variant="quiet" icon="chevron_right" label="Следующий месяц" @click="shift(1)"/>
    </div>
    <div class="days tw:grid tw:grid-cols-7 tw:type-meta tw:text-center">
      <span class="tw:text-muted tw:py-2" v-for="name in ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']" :key="name">{{
          name
        }}</span>
      <template v-for="(date,i) in days" :key="date || i">
        <button class="tw:p-0 tw:bg-transparent tw:no-border tw:text-primary tw:cursor-pointer tw:aspect-cover-square tw:rounded-pill" v-if="date" type="button" :aria-label="date" :aria-pressed="day === date" @click="day = date; close()">
          {{ Number(date.slice(-2)) }}
        </button>
        <span class="tw:text-muted tw:py-2" v-else/>
      </template>
    </div>
    <div v-if="day" class="switches">
      <BaseButton @click="day = ''; close()">Сбросить дату</BaseButton>
    </div>
  </FilterPopover>
</template>
<style scoped>
.days button {
  transition: background var(--motion-feedback) var(--motion-easing), color var(--motion-feedback) var(--motion-easing)
}

.days button:hover {
  background: var(--surface-control)
}

.days button[aria-pressed=true] {
  background: var(--surface-accent);
  color: var(--text-on-accent)
}
</style>
