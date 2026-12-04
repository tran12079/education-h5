<template>
  <div class="admin">
    <van-nav-bar title="管理後台" left-arrow @click-left="goBack" />

    <!-- 統計 -->
    <div class="stats">
      <div class="stat-item">
        <div class="stat-num">{{ courses.length }}</div>
        <div class="stat-label">課程</div>
      </div>
      <div class="stat-item">
        <div class="stat-num">{{ totalLessons }}</div>
        <div class="stat-label">章節</div>
      </div>
      <div class="stat-item">
        <div class="stat-num">{{ categories.length }}</div>
        <div class="stat-label">分類</div>
      </div>
    </div>

    <!-- 新增課程 -->
    <div class="actions">
      <van-button type="primary" round block @click="openAddCourse">＋ 新增課程</van-button>
    </div>

    <!-- 課程列表 -->
    <div v-if="loading" class="loading">
      <van-loading type="spinner" size="24px">載入中...</van-loading>
    </div>
    <div v-else-if="courses.length === 0" class="empty">
      <van-empty description="還沒有課程，點上方新增一門課" />
    </div>
    <div v-else class="course-list">
      <div v-for="course in courses" :key="course.id" class="admin-course-card">
        <div class="card-main" @click="goLessons(course.id)">
          <div class="card-title">{{ course.title }}</div>
          <div class="card-desc">{{ course.description || '暫無描述' }}</div>
          <div class="card-meta">
            <van-tag type="primary" plain>{{ course.category || '技術培訓' }}</van-tag>
            <van-tag plain>{{ lessonCounts[course.id] ?? 0 }} 個章節</van-tag>
          </div>
        </div>
        <div class="card-actions">
          <van-button size="small" plain @click="goLessons(course.id)">章節</van-button>
          <van-button size="small" plain type="primary" @click="openEditCourse(course)">編輯</van-button>
          <van-button size="small" plain type="danger" @click="confirmDeleteCourse(course)">刪除</van-button>
        </div>
      </div>
    </div>

    <!-- 新增／編輯課程表單 -->
    <van-popup v-model:show="showForm" position="bottom" round :style="{ height: '75%' }">
      <div class="form-wrap">
        <div class="form-title">{{ editingCourse ? '編輯課程' : '新增課程' }}</div>
        <van-field v-model="form.title" label="標題" placeholder="例如：冷鍛基礎與多工位製程" />
        <van-field
          v-model="form.description"
          label="簡介"
          type="textarea"
          rows="2"
          autosize
          placeholder="一句話介紹這門課"
        />
        <van-field v-model="form.category" label="分類" placeholder="例如：製程技術" />
        <div class="quick-tags">
          <van-tag
            v-for="cat in categories"
            :key="cat"
            plain
            type="primary"
            class="quick-tag"
            @click="form.category = cat"
          >
            {{ cat }}
          </van-tag>
          <van-tag plain class="quick-tag" @click="form.category = '技術培訓'">技術培訓</van-tag>
        </div>
        <van-field v-model="form.cover_url" label="封面圖網址" placeholder="可留空" />
        <div class="form-actions">
          <van-button round block @click="showForm = false">取消</van-button>
          <van-button type="primary" round block :loading="saving" @click="saveCourse">儲存</van-button>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { coursesAPI, lessonsAPI, type Course, type CourseInput } from '../lib/supabase'

const router = useRouter()

const courses = ref<Course[]>([])
const loading = ref(true)
const saving = ref(false)
const lessonCounts = ref<Record<string, number>>({})
const showForm = ref(false)
const editingCourse = ref<Course | null>(null)
const form = ref({ title: '', description: '', category: '', cover_url: '' })

const totalLessons = computed(() =>
  Object.values(lessonCounts.value).reduce((sum, n) => sum + n, 0),
)
const categories = computed(() => {
  const set = new Set<string>()
  for (const c of courses.value) set.add(c.category || '技術培訓')
  return [...set]
})

const fetchCourses = async () => {
  try {
    loading.value = true
    courses.value = await coursesAPI.getCourses()
    const counts: Record<string, number> = {}
    await Promise.all(
      courses.value.map(async (c) => {
        counts[c.id] = await lessonsAPI.getLessonCount(c.id)
      }),
    )
    lessonCounts.value = counts
  } catch (error) {
    console.error('載入課程失敗:', error)
    showToast('載入課程失敗')
  } finally {
    loading.value = false
  }
}

const openAddCourse = () => {
  editingCourse.value = null
  form.value = { title: '', description: '', category: '', cover_url: '' }
  showForm.value = true
}

const openEditCourse = (course: Course) => {
  editingCourse.value = course
  form.value = {
    title: course.title,
    description: course.description ?? '',
    category: course.category ?? '',
    cover_url: course.cover_url ?? '',
  }
  showForm.value = true
}

const saveCourse = async () => {
  if (!form.value.title.trim()) {
    showToast('請填寫課程標題')
    return
  }
  try {
    saving.value = true
    const input: CourseInput = {
      title: form.value.title.trim(),
      description: form.value.description?.trim() || null,
      category: form.value.category?.trim() || '技術培訓',
      cover_url: form.value.cover_url?.trim() || null,
    }
    if (editingCourse.value) {
      await coursesAPI.updateCourse(editingCourse.value.id, input)
      showToast('課程已更新')
    } else {
      await coursesAPI.createCourse(input)
      showToast('課程已新增')
    }
    showForm.value = false
    await fetchCourses()
  } catch (error) {
    console.error('儲存課程失敗:', error)
    showToast('儲存失敗，請再試一次')
  } finally {
    saving.value = false
  }
}

const confirmDeleteCourse = async (course: Course) => {
  try {
    await showConfirmDialog({
      title: '刪除課程',
      message: `確定要刪除「${course.title}」嗎？底下的章節也會一起刪除。`,
      confirmButtonText: '刪除',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }
  try {
    await coursesAPI.deleteCourse(course.id)
    showToast('已刪除')
    await fetchCourses()
  } catch (error) {
    console.error('刪除課程失敗:', error)
    showToast('刪除失敗，請再試一次')
  }
}

const goLessons = (courseId: string) => {
  router.push(`/admin/course/${courseId}`)
}

const goBack = () => {
  router.push('/')
}

onMounted(() => {
  fetchCourses()
})
</script>

<style scoped>
.admin {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 20px;
}

.stats {
  display: flex;
  background: #fff;
  margin: 12px 16px;
  border-radius: 12px;
  padding: 16px 0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.stat-item {
  flex: 1;
  text-align: center;
}

.stat-num {
  font-size: 22px;
  font-weight: 700;
  color: #667eea;
}

.stat-label {
  font-size: 12px;
  color: #999;
  margin-top: 2px;
}

.actions {
  padding: 0 16px 12px;
}

.loading,
.empty {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 200px;
}

.course-list {
  padding: 0 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.admin-course-card {
  background: #fff;
  border-radius: 12px;
  padding: 14px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.card-main {
  cursor: pointer;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.card-desc {
  font-size: 13px;
  color: #666;
  line-height: 1.4;
  margin: 6px 0 8px;
}

.card-meta {
  display: flex;
  gap: 6px;
}

.card-actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.card-actions .van-button {
  flex: 1;
}

.form-wrap {
  padding: 20px 16px 24px;
  overflow-y: auto;
  height: 100%;
}

.form-title {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 12px;
}

.quick-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 4px 16px 8px;
}

.quick-tag {
  cursor: pointer;
}

.form-actions {
  display: flex;
  gap: 12px;
  margin-top: 16px;
}

.form-actions .van-button {
  flex: 1;
}
</style>
