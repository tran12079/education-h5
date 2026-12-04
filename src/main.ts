import { createApp } from 'vue'
import Vant from 'vant'
import 'vant/lib/index.css'
import './style.css'
import App from './App.vue'
import router from './router'
import pinia from './store'

const app = createApp(App)
app.use(Vant)
app.use(router)
app.use(pinia)
app.mount('#app')