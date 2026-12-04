<template>
  <div class="admin-course">
    <van-nav-bar
      :title="course?.title || '章節管理'"
      left-arrow
      @click-left="goBack"
    />

    <div v-if="course" class="course-info">
      <van-tag type="primary" plain>{{ course.category || '技術培訓' }}</van-tag>
      <div class="course-desc">{{ course.description || '' }}</div>
    </div>

    <!-- 新增章節 -->
    <div class="actions">
      <van-button type="primary" round block @click="openAddLesson">＋ 新增章節</van-button>
    </div>

    <!-- 章節列表 -->
    <div v-if="loading" class="loading">
      <van-loading type="spinner" size="24px">載入中...</van-loading>
    </div>
    <div v-else-if="lessons.length === 0" class="empty">
      <van-empty description="還沒有章節，點上方新增第一個章節" />
    </div>
    <div v-else class="lesson-list">
      <div v-for="(lesson, index) in lessons" :key="lesson.id" class="lesson-row">
        <div class="lesson-order">{{ lesson.page_order + 1 }}</div>
        <div class="lesson-main">
          <van-tag :type="typeTag(lesson.type)" plain>{{ typeLabel(lesson.type) }}</van-tag>
          <div class="lesson-title">{{ lessonTitle(lesson) }}</div>
        </div>
        <div class="lesson-actions">
          <van-button size="mini" plain :disabled="index === 0" @click="moveLesson(index, -1)">↑</van-button>
          <van-button size="mini" plain :disabled="index === lessons.length - 1" @click="moveLesson(index, 1)">↓</van-button>
          <van-button size="mini" plain type="primary" @click="openEditLesson(lesson)">編輯</van-button>
          <van-button size="mini" plain type="danger" @click="confirmDeleteLesson(lesson)">刪除</van-button>
        </div>
      </div>
    </div>

    <!-- 新增／編輯章節表單 -->
    <van-popup v-model:show="showForm" position="bottom" round :style="{ height: '85%' }">
      <div class="form-wrap">
        <div class="form-title">{{ editingLesson ? '編輯章節' : '新增章節' }}</div>

        <div class="form-label">章節類型</div>
        <van-radio-group v-model="form.type" direction="horizontal" class="type-group">
          <van-radio name="cover">封面</van-radio>
          <van-radio name="text">文字</van-radio>
          <van-radio name="video">影片</van-radio>
          <van-radio name="image">圖紙</van-radio>
          <van-radio name="sop">SOP</van-radio>
          <van-radio name="quiz">測驗</van-radio>
        </van-radio-group>

        <van-field v-model="form.title" label="標題" placeholder="章節標題" />

        <!-- 封面 -->
        <template v-if="form.type === 'cover'">
          <van-field v-model="form.subtitle" label="副標題" placeholder="一句話說明這門課" />
        </template>

        <!-- 文字 -->
        <template v-if="form.type === 'text'">
          <van-field
            v-model="form.content"
            label="內文"
            type="textarea"
            rows="6"
            autosize
            placeholder="支援 **粗體**、*斜體*，換行會自動分段"
          />
        </template>

        <!-- 影片 -->
        <template v-if="form.type === 'video'">
          <van-field v-model="form.video_url" label="影片網址" placeholder="https://..." />
        </template>

        <!-- 圖紙 -->
        <template v-if="form.type === 'image'">
          <van-field v-model="form.image_url" label="圖片網址" placeholder="圖紙圖片的網址" />
          <van-field
            v-model="form.description"
            label="圖紙說明"
            type="textarea"
            rows="3"
            autosize
            placeholder="說明這張圖紙的重點"
          />
        </template>

        <!-- SOP -->
        <template v-if="form.type === 'sop'">
          <van-field
            v-model="form.stepsText"
            label="步驟"
            type="textarea"
            rows="6"
            autosize
            placeholder="一行一個步驟，例如：&#10;1. 停機斷電掛牌&#10;2. 清潔模座"
          />
        </template>

        <!-- 測驗 -->
        <template v-if="form.type === 'quiz'">
          <van-field v-model="form.question" label="題目" placeholder="測驗題目" />
          <van-field v-model="form.options[0]" label="選項 1" placeholder="選項內容" />
          <van-field v-model="form.options[1]" label="選項 2" placeholder="選項內容" />
          <van-field v-model="form.options[2]" label="選項 3" placeholder="選項內容" />
          <van-field v-model="form.options[3]" label="選項 4" placeholder="選項內容" />
          <div class="form-label">正確答案</div>
          <van-radio-group v-model="form.correct_answer" direction="horizontal" class="type-group">
            <van-radio :name="0">選項 1</van-radio>
            <van-radio :name="1">選項 2</van-radio>
            <van-radio :name="2">選項 3</van-radio>
            <van-radio :name="3">選項 4</van-radio>
          </van-radio-group>
        </template>

        <div class="form-actions">
          <van-button round block @click="showForm = false">取消</van-button>
          <van-button type="primary" round block :loading="saving" @click="saveLesson">儲存</van-button>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import {
  coursesAPI,
  lessonsAPI,
  type Course,
  type Lesson,
  type LessonContent,
} from '../lib/supabase'

const route = useRoute()
const router = useRouter()
const courseId = route.params.id as string

const course = ref<Course | null>(null)
const lessons = ref<Lesson[]>([])
const loading = ref(true)
const saving = ref(false)
const showForm = ref(false)
const editingLesson = ref<Lesson | null>(null)

const form = ref({
  type: 'text' as Lesson['type'],
  title: '',
  subtitle: '',
  content: '',
  video_url: '',
  image_url: '',
  description: '',
  stepsText: '',
  question: '',
  options: ['', '', '', ''],
  correct_answer: 0,
})

const TYPE_LABELS: Record<Lesson['type'], string> = {
  cover: '封面',
  text: '文字',
  video: '影片',
  image: '圖紙',
  sop: 'SOP',
  quiz: '測驗',
}

const typeLabel = (t: Lesson['type']) => TYPE_LABELS[t] ?? t
const typeTag = (t: Lesson['type']) => {
  if (t === 'quiz') return 'warning'
  if (t === 'cover') return 'primary'
  if (t === 'sop') return 'success'
  return 'default'
}

const lessonTitle = (lesson: Lesson) =>
  lesson.content?.title || lesson.content?.question || TYPE_LABELS[lesson.type]

const fetchData = async () => {
  try {
    loading.value = true
    const [courseData, lessonsData] = await Promise.all([
      coursesAPI.getCourse(courseId),
      lessonsAPI.getLessons(courseId),
    ])
    course.value = courseData
    lessons.value = lessonsData
  } catch (error) {
    console.error('載入章節失敗:', error)
    showToast('載入失敗')
  } finally {
    loading.value = false
  }
}

const resetForm = () => {
  form.value = {
    type: 'text',
    title: '',
    subtitle: '',
    content: '',
    video_url: '',
    image_url: '',
    description: '',
    stepsText: '',
    question: '',
    options: ['', '', '', ''],
    correct_answer: 0,
  }
}

const openAddLesson = () => {
  editingLesson.value = null
  resetForm()
  showForm.value = true
}

const openEditLesson = (lesson: Lesson) => {
  editingLesson.value = lesson
  const c = lesson.content ?? {}
  resetForm()
  form.value.type = lesson.type
  form.value.title = c.title ?? ''
  form.value.subtitle = c.subtitle ?? ''
  form.value.content = c.content ?? ''
  form.value.video_url = c.video_url ?? ''
  form.value.image_url = c.image_url ?? ''
  form.value.description = c.description ?? ''
  form.value.stepsText = (c.steps ?? []).join('\n')
  form.value.question = c.question ?? ''
  form.value.options = [...(c.options ?? ['', '', '', '']), '', '', '', ''].slice(0, 4)
  form.value.correct_answer = c.correct_answer ?? 0
  showForm.value = true
}

const buildContent = (): LessonContent => {
  const f = form.value
  switch (f.type) {
    case 'cover':
      return { title: f.title, subtitle: f.subtitle }
    case 'text':
      return { title: f.title, content: f.content }
    case 'video':
      return { title: f.title, video_url: f.video_url }
    case 'image':
      return { title: f.title, image_url: f.image_url, description: f.description }
    case 'sop':
      return {
        title: f.title,
        steps: f.stepsText.split('\n').map((s) => s.trim()).filter(Boolean),
      }
    case 'quiz':
      return {
        title: f.title,
        question: f.question,
        options: f.options.map((o) => o.trim()),
        correct_answer: f.correct_answer,
      }
    default:
      return { title: f.title }
  }
}

const saveLesson = async () => {
  if (!form.value.title.trim()) {
    showToast('請填寫章節標題')
    return
  }
  if (form.value.type === 'quiz') {
    if (!form.value.question.trim() || form.value.options.some((o) => !o.trim())) {
      showToast('請把題目與四個選項都填好')
      return
    }
  }
  try {
    saving.value = true
    const content = buildContent()
    if (editingLesson.value) {
      await lessonsAPI.updateLesson(editingLesson.value.id, form.value.type, content)
      showToast('章節已更新')
    } else {
      const maxOrder = lessons.value.reduce((m, l) => Math.max(m, l.page_order), -1)
      await lessonsAPI.createLesson(courseId, maxOrder + 1, form.value.type, content)
      showToast('章節已新增')
    }
    showForm.value = false
    await fetchData()
  } catch (error) {
    console.error('儲存章節失敗:', error)
    showToast('儲存失敗，請再試一次')
  } finally {
    saving.value = false
  }
}

const confirmDeleteLesson = async (lesson: Lesson) => {
  try {
    await showConfirmDialog({
      title: '刪除章節',
      message: `確定要刪除「${lessonTitle(lesson)}」嗎？`,
      confirmButtonText: '刪除',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }
  try {
    await lessonsAPI.deleteLesson(lesson.id)
    showToast('已刪除')
    await fetchData()
  } catch (error) {
    console.error('刪除章節失敗:', error)
    showToast('刪除失敗，請再試一次')
  }
}

const moveLesson = async (index: number, direction: -1 | 1) => {
  const target = index + direction
  if (target < 0 || target >= lessons.value.length) return
  const a = lessons.value[index]
  const b = lessons.value[target]
  try {
    // 用暫存順序避免唯一衝突（若有），先把 a 移到一個極大值
    await lessonsAPI.moveLesson(a.id, 10000 + a.page_order)
    await lessonsAPI.moveLesson(b.id, a.page_order)
    await lessonsAPI.moveLesson(a.id, b.page_order)
    await fetchData()
  } catch (error) {
    console.error('調整順序失敗:', error)
    showToast('調整失敗，請再試一次')
    await fetchData()
  }
}

const goBack = () => {
  router.push('/admin')
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped>
.admin-course {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 20px;
}

.course-info {
  background: #fff;
  margin: 12px 16px;
  border-radius: 12px;
  padding: 14px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.course-desc {
  font-size: 13px;
  color: #666;
  margin-top: 8px;
  line-height: 1.4;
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

.lesson-list {
  padding: 0 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.lesson-row {
  display: flex;
  align-items: center;
  gap: 10px;
  background: #fff;
  border-radius: 12px;
  padding: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.lesson-order {
  width: 28px;
  height: 28px;
  line-height: 28px;
  text-align: center;
  border-radius: 50%;
  background: #f0f0f0;
  font-weight: 600;
  font-size: 13px;
  flex-shrink: 0;
}

.lesson-main {
  flex: 1;
  min-width: 0;
}

.lesson-title {
  font-size: 14px;
  font-weight: 600;
  color: #333;
  margin-top: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lesson-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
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

.form-label {
  font-size: 14px;
  color: #333;
  padding: 8px 16px 4px;
}

.type-group {
  padding: 8px 16px;
  flex-wrap: wrap;
  gap: 8px;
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
