import { createApp } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import ShowcaseApp from './ShowcaseApp.vue'
import '@/assets/styles/index.css'
import 'virtual:editorial-typography.css'

// Match the links in layout samples without opening the real application.
const Placeholder = { render: () => null }
const router = createRouter({
  history: createMemoryHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: Placeholder },
    { path: '/about', component: Placeholder },
  ],
})
createApp(ShowcaseApp).use(router).mount('#app')
