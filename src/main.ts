import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './assets/styles/index.css'
import 'virtual:editorial-typography.css'

createApp(App).use(createPinia()).use(router).mount('#app')
