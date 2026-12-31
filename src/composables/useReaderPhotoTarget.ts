import {createSharedComposable, useDevicePixelRatio, useWindowSize} from '@vueuse/core'
import {ref, watchEffect} from 'vue'
import {readerPhotoTargetWidth} from '@/utils/responsiveImage'

// One viewport subscription for every inline/gallery image in the reader.
// Keep the highest needed size while the article is open: a smaller viewport
// doesn't warrant downloading another image, but an expanded one can upgrade.
export const useReaderPhotoTarget = createSharedComposable(() => {
  const {width} = useWindowSize()
  const {pixelRatio} = useDevicePixelRatio()
  const target = ref(0)
  watchEffect(() => {
    target.value = Math.max(target.value, readerPhotoTargetWidth(width.value, pixelRatio.value))
  })
  return target
})
