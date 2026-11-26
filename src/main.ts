import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import 'medeo-font/sans.css'
import './assets/styles/tokens.css'
import './assets/styles/main.css'
import './assets/styles/themes/glass.css'

createApp(App).use(createPinia()).use(router).mount('#app')
