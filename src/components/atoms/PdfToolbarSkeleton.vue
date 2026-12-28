<template>
  <div class="pdf-reader__toolbar tw:flex tw:flex-wrap tw:justify-between tw:items-center tw:gap-2 tw:p-2 tw:rounded-card tw:bg-paper"
       data-pdf-toolbar-skeleton aria-hidden="true">
    <div class="editorial-shimmer tw:flex tw:items-center tw:gap-1 tw:p-1 tw:rounded-pill">
      <span v-for="i in 3" :key="i" class="tw:size-tap tw:flex-none"/>
    </div>
    <span class="editorial-shimmer tw:size-tap tw:flex-none tw:rounded-pill"/>
  </div>
</template>
