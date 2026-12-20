import { createRouter, createWebHistory } from 'vue-router'
import Home from '../pages/Home.vue'
import Course from '../pages/Course.vue'
import Admin from '../pages/Admin.vue'
import AdminCourse from '../pages/AdminCourse.vue'
import Exam from '../pages/Exam.vue'
import { isAdmin } from '../lib/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: Home },
    { path: '/exam', name: 'exam', component: Exam, meta: { requiresAdmin: true } },
    { path: '/course/:id', name: 'course', component: Course },
    { path: '/admin', name: 'admin', component: Admin, meta: { requiresAdmin: true } },
    { path: '/admin/course/:id', name: 'admin-course', component: AdminCourse, meta: { requiresAdmin: true } },
  ],
})

// 管理後台只開放給管理員；一般員工直接輸入網址也會被擋回首頁
router.beforeEach((to) => {
  if (to.meta.requiresAdmin && !isAdmin()) {
    return { path: '/' }
  }
  return true
})

export default router
