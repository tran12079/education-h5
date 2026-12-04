import { createRouter, createWebHistory } from 'vue-router'
import Home from '../pages/Home.vue'
import Course from '../pages/Course.vue'
import Admin from '../pages/Admin.vue'
import AdminCourse from '../pages/AdminCourse.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: Home },
    { path: '/course/:id', name: 'course', component: Course },
    { path: '/admin', name: 'admin', component: Admin },
    { path: '/admin/course/:id', name: 'admin-course', component: AdminCourse },
  ],
})

export default router
