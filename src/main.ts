import {createApp} from 'vue'
import {createPinia} from 'pinia'
import App from './App.vue'
import router from './router'
import {usePlayerStore} from '@/stores/player'
import { installEditorialTypography } from '@/utils/domTypography'
import { installShimmerVisibility } from '@/utils/shimmerVisibility'
import { installWheelScroll } from '@/utils/wheelScroll'
import './assets/styles/index.css'
import '@/assets/styles/typography.css'
import '@/assets/styles/tailwind.app.css'

const pinia = createPinia()
const app = createApp(App).use(pinia).use(router)

// Do not paint the shell without the resolved lazy route and its theme.
void router.isReady().then(() => {
  const root = document.getElementById('app')
  if (!root) return
  usePlayerStore(pinia).enablePersistence()
  app.mount(root)
  app.onUnmount(installEditorialTypography(root))
  app.onUnmount(installShimmerVisibility(root))
  app.onUnmount(installWheelScroll())
})
