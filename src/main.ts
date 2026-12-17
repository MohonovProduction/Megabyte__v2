import {createApp} from 'vue'
import {createPinia} from 'pinia'
import App from './App.vue'
import router from './router'
import './assets/styles/index.css'
import 'virtual:editorial-typography.css'

const app = createApp(App).use(createPinia()).use(router)

// Do not paint the shell without the resolved lazy route and its theme.
void router.isReady().then(() => app.mount('#app'))
