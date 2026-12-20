<template>
  <div class="home">
    <!-- 頭部 -->
    <div class="header">
      <h1>教育平台</h1>
      <div class="header-right">
        <span class="user-info">{{ userEmail || '未登錄' }}</span>
        <van-button v-if="isAdminRole" size="small" plain round @click="goAdmin" class="admin-btn">
          管理
        </van-button>
        <van-button size="small" plain round @click="lockSite" class="admin-btn">
          鎖定
        </van-button>
      </div>
    </div>

    <!-- 培訓考試入口 -->
    <router-link v-if="isAdminRole" class="exam-entry" to="/exam">
      <span class="exam-entry-title">📝 公司培訓考試</span>
      <span class="exam-entry-sub">模擬考試・闖關練習・申論題，點此前往</span>
    </router-link>
    <div v-else class="exam-entry exam-entry-disabled">
      <span class="exam-entry-title">📝 公司培訓考試</span>
      <span class="exam-entry-sub">僅管理員可開啟</span>
    </div>

    <!-- 搜尋 -->
    <div class="search-bar">
      <van-search
        v-model="searchKeyword"
        placeholder="搜尋課程名稱或內容"
        shape="round"
        clearable
      />
    </div>

    <!-- 第一層：分類導航卡片 -->
    <div class="nav-section">
      <div class="section-title">課程分類</div>
      <div class="category-grid">
        <div
          class="category-card"
          :class="{ active: selectedCategory === null }"
          @click="selectCategory(null)"
        >
          <div class="category-icon" style="background: #667eea">全</div>
          <div class="category-name">全部課程</div>
          <div class="category-count">{{ courses.length }} 門</div>
        </div>
        <div
          v-for="(cat, index) in categories"
          :key="cat.name"
          class="category-card"
          :class="{ active: selectedCategory === cat.name }"
          @click="selectCategory(cat.name)"
        >
          <div class="category-icon" :style="{ background: categoryColor(index) }">
            {{ cat.name.slice(0, 1) }}
          </div>
          <div class="category-name">{{ cat.name }}</div>
          <div class="category-count">{{ cat.count }} 門</div>
        </div>
      </div>
    </div>

    <!-- 第二層：課程卡片 -->
    <div class="courses-container">
      <div class="section-title">
        {{ selectedCategory || '全部課程' }}
        <span class="section-sub" v-if="selectedCategory">（點分類卡片可切換）</span>
      </div>

      <div v-if="loading" class="loading">
        <van-loading type="spinner" size="24px">載入中...</van-loading>
      </div>

      <div v-else-if="filteredCourses.length === 0" class="empty">
        <van-empty description="暫無課程" />
      </div>

      <div v-else class="courses-grid">
        <van-card
          v-for="course in filteredCourses"
          :key="course.id"
          :desc="course.description || ''"
          :thumb="course.cover_url || '/default-cover.jpg'"
          class="course-card"
          @click="goToCourse(course.id)"
        >
          <template #title>
            <div class="course-title">{{ course.title }}</div>
          </template>
          <template #desc>
            <div class="course-description">{{ course.description || '暫無描述' }}</div>
          </template>
          <template #tags>
            <van-tag type="primary" plain>{{ course.category || '技術培訓' }}</van-tag>
            <van-tag plain>{{ lessonCounts[course.id] ?? 0 }} 個章節</van-tag>
          </template>
          <template #footer>
            <div class="course-footer">
              <van-tag type="success" v-if="getCourseProgress(course.id).isCompleted">
                已完成
              </van-tag>
              <van-tag type="primary" v-else-if="getCourseProgress(course.id).currentPage > 0">
                {{ getCourseProgress(course.id).currentPage }}/{{ lessonCounts[course.id] ?? 0 }}
              </van-tag>
              <van-tag type="default" v-else>
                未開始
              </van-tag>
            </div>
          </template>
        </van-card>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { coursesAPI, lessonsAPI, type Course } from '../lib/supabase'
import { useLearningStore } from '../store/learning'
import { isAdmin, lock } from '../lib/auth'

const router = useRouter()
const learningStore = useLearningStore()

const isAdminRole = ref(isAdmin())

const courses = ref<Course[]>([])
const loading = ref(true)
const userEmail = ref('')
const searchKeyword = ref('')
const selectedCategory = ref<string | null>(null)
const lessonCounts = ref<Record<string, number>>({})

const CATEGORY_COLORS = ['#f093fb', '#4facfe', '#43e97b', '#fa709a', '#fda085', '#a18cd1', '#667eea', '#38bdf8']

// 分類統計（依課程出現順序）
const categories = computed(() => {
  const map = new Map<string, number>()
  for (const c of courses.value) {
    const name = c.category || '技術培訓'
    map.set(name, (map.get(name) ?? 0) + 1)
  }
  return [...map.entries()].map(([name, count]) => ({ name, count }))
})

const categoryColor = (index: number) => CATEGORY_COLORS[index % CATEGORY_COLORS.length]

// 第二層：依分類與搜尋關鍵字篩選
const filteredCourses = computed(() => {
  const keyword = searchKeyword.value.trim()
  return courses.value.filter((c) => {
    if (selectedCategory.value && (c.category || '技術培訓') !== selectedCategory.value) return false
    if (keyword && !`${c.title}${c.description ?? ''}`.includes(keyword)) return false
    return true
  })
})

const selectCategory = (name: string | null) => {
  selectedCategory.value = name
}

// 獲取課程列表
const fetchCourses = async () => {
  try {
    loading.value = true
    courses.value = await coursesAPI.getCourses()
    // 順便抓每門課的章節數
    const counts: Record<string, number> = {}
    await Promise.all(
      courses.value.map(async (c) => {
        counts[c.id] = await lessonsAPI.getLessonCount(c.id)
      }),
    )
    lessonCounts.value = counts
  } catch (error) {
    console.error('獲取課程失敗:', error)
    showToast('獲取課程失敗')
  } finally {
    loading.value = false
  }
}

// 獲取課程進度
const getCourseProgress = (courseId: string) => {
  return learningStore.getCourseProgress(courseId).value
}

// 跳轉到課程詳情
const goToCourse = (courseId: string) => {
  router.push(`/course/${courseId}`)
}

// 前往管理後台
const goAdmin = () => {
  router.push('/admin')
}

// 重新上鎖（清除本次登入身分，回到密碼畫面）
const lockSite = () => {
  lock()
  window.location.reload()
}

// 初始化
const init = async () => {
  // 這裡可以實現用戶登錄邏輯，暫時使用默認郵箱
  const defaultEmail = 'student@example.com'
  userEmail.value = defaultEmail

  await learningStore.getUserProgress(defaultEmail)
  await fetchCourses()
}

onMounted(() => {
  init()
})
</script>

<style scoped>
.home {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 20px;
}

.header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.header h1 {
  font-size: 24px;
  font-weight: 600;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.user-info {
  font-size: 14px;
  opacity: 0.9;
}

.admin-btn {
  color: #fff;
  border-color: rgba(255, 255, 255, 0.8);
  background: rgba(255, 255, 255, 0.15);
}

.exam-entry {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 16px 16px 0;
  padding: 16px;
  border-radius: 12px;
  background: linear-gradient(135deg, #2563eb, #1d4ed8);
  color: #fff;
  text-decoration: none;
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.35);
}

.exam-entry-title {
  font-size: 18px;
  font-weight: 700;
}

.exam-entry-sub {
  font-size: 13px;
  opacity: 0.9;
}

.exam-entry-disabled { opacity: 0.55; pointer-events: none; }

.search-bar {
  padding: 12px 16px 0;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  padding: 16px 16px 8px;
}

.section-sub {
  font-size: 12px;
  font-weight: 400;
  color: #999;
}

.nav-section {
  padding-bottom: 4px;
}

.category-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  padding: 0 16px;
}

.category-card {
  background: #fff;
  border-radius: 12px;
  padding: 14px 8px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  cursor: pointer;
  border: 2px solid transparent;
}

.category-card.active {
  border-color: #667eea;
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.25);
}

.category-icon {
  width: 44px;
  height: 44px;
  line-height: 44px;
  border-radius: 50%;
  color: #fff;
  font-size: 18px;
  font-weight: 600;
  margin: 0 auto 8px;
}

.category-name {
  font-size: 14px;
  font-weight: 600;
  color: #333;
}

.category-count {
  font-size: 12px;
  color: #999;
  margin-top: 2px;
}

.courses-container {
  padding: 0 16px 16px;
}

.loading {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 200px;
}

.empty {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 200px;
}

.courses-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

.course-card {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: transform 0.2s ease;
}

.course-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.course-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.course-description {
  font-size: 14px;
  color: #666;
  line-height: 1.4;
  margin-bottom: 12px;
}

.course-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .courses-grid {
    grid-template-columns: 1fr;
  }

  .header h1 {
    font-size: 20px;
  }
}
</style>
