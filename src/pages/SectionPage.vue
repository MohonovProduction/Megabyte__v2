<script setup lang="ts">
import PageStatus from '@/components/molecules/PageStatus.vue'

defineProps<{ section: string }>()
</script>

<template>
  <PageStatus :title="section" caption="Раздел" description="Поиск пока недоступен."/>
</template>
