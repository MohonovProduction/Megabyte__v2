<script setup lang="ts">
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
  <button v-else-if="error" class="editorial-button" @click="$emit('retry')">Повторить загрузку</button>
</template>
