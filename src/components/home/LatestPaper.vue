<script setup lang="ts">
import BaseButton from '@/components/atoms/BaseButton.vue'
import type { Paper } from '@/types/content'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'
import EditorialSkeleton from '@/components/atoms/EditorialSkeleton.vue'

defineProps<{ issue?: Paper; label?: string; loading: boolean; error: boolean }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <ArchiveCard v-if="issue" :title="label ?? issue.title" :cover="issue.cover" paper
               :to="{ name: 'newspaper', params: { id: issue.id } }"/>
  <EditorialSkeleton v-else-if="loading" variant="paper"/>
  <BaseButton v-else-if="error" @click="$emit('retry')">Повторить загрузку</BaseButton>
</template>
