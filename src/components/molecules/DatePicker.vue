<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import FilterPopover from './FilterPopover.vue'
import IconButton from '../atoms/IconButton.vue'
import BaseButton from '../atoms/BaseButton.vue'
import { calendarDays } from '@/utils/catalog'
const day = defineModel<string>({ required:true })
const month = ref(new Date())
watch(day, value => { if (value) month.value = new Date(value + 'T12:00:00') }, { immediate:true })
const days = computed(() => calendarDays(month.value.getFullYear(), month.value.getMonth()))
function shift(delta: number) {
  month.value = new Date(month.value.getFullYear(), month.value.getMonth() + delta, 1)
}
</script>
<template>
  <FilterPopover :label="day ? day.split('-').reverse().join('.') : 'Дата'" icon="calendar_month" v-slot="{ close }">
    <div class="month">
      <IconButton variant="quiet" icon="chevron_left" label="Предыдущий месяц" @click="shift(-1)"/>
      <span aria-live="polite">{{ month.toLocaleDateString('ru', {month:'long',year:'numeric'}) }}</span>
      <IconButton variant="quiet" icon="chevron_right" label="Следующий месяц" @click="shift(1)"/>
    </div>
    <div class="days">
      <span v-for="name in ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']" :key="name">{{ name }}</span>
      <template v-for="(date,i) in days" :key="date || i">
        <button v-if="date" type="button" :aria-label="date" :aria-pressed="day === date" @click="day = date; close()">{{ Number(date.slice(-2)) }}</button>
        <span v-else/>
      </template>
    </div>
    <div v-if="day" class="switches"><BaseButton @click="day = ''; close()">Сбросить дату</BaseButton></div>
  </FilterPopover>
</template>
<style scoped>
.month { display:flex; align-items:center; justify-content:space-between; font:var(--type-badge) }
.days { display:grid; grid-template-columns:repeat(7,1fr); font:var(--type-meta); text-align:center }
.days span { color: var(--text-muted); padding-block:var(--space-2) }
.days button { padding:0; background:transparent; border:none; color:var(--text-primary); border-radius:50%; cursor:pointer; font:inherit; transition:background var(--motion-feedback),color var(--motion-feedback) }
.days button { aspect-ratio:1 }
.days button:hover { background:var(--surface-control) }
.days button[aria-pressed=true] { background:var(--surface-accent); color:var(--text-on-accent) }
</style>
