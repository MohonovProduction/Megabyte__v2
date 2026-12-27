import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import ShowcaseApp from './ShowcaseApp.vue'
import { installEditorialTypography } from '@/utils/domTypography'
import { installShimmerVisibility } from '@/utils/shimmerVisibility'
import { createPodcastDemo, podcastDemoKey } from './podcastDemo'
import { installShowcaseApi } from './apiDemo'
import '@/assets/styles/index.css'
import '@/assets/styles/typography.css'
import '@/assets/styles/tailwind.showcase.css'
import './featured-grid.css'

// Match the links in layout samples without opening the real application.
const Placeholder = { render: () => null }
const router = createRouter({
  history: createMemoryHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: Placeholder },
    { path: '/articles', name: 'articles', component: Placeholder },
    { path: '/authors/:id', name: 'author', component: Placeholder },
    { path: '/topics/:topic', name: 'topic', component: Placeholder },
    { path: '/about', component: Placeholder },
    { path: '/publication/:id', name: 'publication', component: Placeholder },
    { path: '/paper-materials', children: [
      { path: '', component: Placeholder },
      { path: 'newspaper', component: Placeholder },
      { path: 'newtone', component: Placeholder },
      { path: 'newspaper/:id', component: Placeholder },
      { path: 'newtone/:id', component: Placeholder },
    ] },
    { path: '/stories', component: Placeholder },
    { path: '/search', name: 'search', component: Placeholder },
    { path: '/podcasts', name: 'podcasts', component: Placeholder },
    { path: '/podcasts/:id', name: 'podcast', component: Placeholder },
  ],
})
installShowcaseApi()
const pinia = createPinia()
const app = createApp(ShowcaseApp).use(pinia).use(router)
app.provide(podcastDemoKey, createPodcastDemo(pinia))
const root = document.getElementById('app')
if (root) {
  app.mount(root)
  app.onUnmount(installEditorialTypography(root))
  app.onUnmount(installShimmerVisibility(root))
}
