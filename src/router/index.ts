import { createRouter, createWebHistory } from 'vue-router'
import Home from '../pages/Home.vue'
import Course from '../pages/Course.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: Home },
    { path: '/course/:id', name: 'course', component: Course },
  ],
})

export default router
