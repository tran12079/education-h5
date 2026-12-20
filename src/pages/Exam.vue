<template>
  <div class="exam">
    <div class="header">
      <van-button size="small" plain round @click="$router.push('/')">← 首頁</van-button>
      <h1>公司培訓考試</h1>
      <span></span>
    </div>

    <div v-if="loading" class="center">載入題庫中…</div>

    <!-- 選模式 -->
    <div v-else-if="stage === 'menu'" class="menu">
      <van-field v-model="name" label="姓名" placeholder="輸入姓名" />
      <p class="hint">題庫共 {{ questions.length }} 題（含申論 {{ essayCount }} 題，不列入記分）</p>
      <van-button block type="primary" @click="startMock">全真模擬考試（20 題＋申論）</van-button>
      <van-button block plain type="primary" @click="startPractice('seq')">順序練習</van-button>
      <van-button block plain type="primary" @click="startPractice('rand')">隨機練習</van-button>
      <van-button block plain type="primary" @click="startPractice('essay')">✍️ 申論練習（不列入記分）</van-button>
      <div class="chapters">
        <div class="section-title">依章節練習</div>
        <van-button v-for="c in chapters" :key="c" size="small" plain round @click="startChapter(c)">{{ c }}</van-button>
      </div>
    </div>

    <!-- 作答 -->
    <div v-else-if="stage === 'quiz' && current" class="quiz">
      <div class="progress">第 {{ idx + 1 }} / {{ queue.length }} 題・{{ current.chapter }}・{{ typeLabel(current.type) }}</div>
      <van-progress :percentage="Math.round((idx / queue.length) * 100)" />
      <p class="stem">{{ current.stem }}</p>

      <template v-if="current.type === 'essay'">
        <van-field v-model="essayText" type="textarea" rows="6" placeholder="寫下你的看法…" />
      </template>
      <template v-else-if="current.type === 'fill'">
        <van-field v-model="fillText" placeholder="輸入答案" />
      </template>
      <template v-else-if="current.type === 'multiple'">
        <van-checkbox-group v-model="picked">
          <van-cell v-for="(opt, i) in current.options" :key="i" :title="opt" clickable @click="toggle(i)">
            <template #right-icon><van-checkbox :name="i" /></template>
          </van-cell>
        </van-checkbox-group>
      </template>
      <template v-else>
        <van-radio-group v-model="pickedOne">
          <van-cell v-for="(opt, i) in current.options" :key="i" :title="opt" clickable @click="pickedOne = i">
            <template #right-icon><van-radio :name="i" /></template>
          </van-cell>
        </van-radio-group>
      </template>

      <div v-if="showResult" class="result" :class="lastCorrect ? 'ok' : 'bad'">
        <p v-if="current.type === 'essay'">已記錄你的作答（申論不列入記分）</p>
        <p v-else>{{ lastCorrect ? '✅ 答對了' : '❌ 答錯了' }}<span v-if="!lastCorrect">，正確答案：{{ correctText }}</span></p>
        <p v-if="current.explanation" class="explain">{{ current.explanation }}</p>
      </div>

      <van-button v-if="!showResult" block type="primary" @click="submit">送出</van-button>
      <van-button v-else block type="primary" @click="next">{{ idx + 1 >= queue.length ? '看結果' : '下一題' }}</van-button>
    </div>

    <!-- 結果 -->
    <div v-else-if="stage === 'done'" class="done">
      <h2>{{ mode === 'mock' ? '模擬考試結果' : '練習完成' }}</h2>
      <p class="score">{{ score }} 分</p>
      <p>答對 {{ correctCount }} / {{ scoredTotal }} 題<span v-if="mode === 'mock'">，{{ passed ? '🎉 通過' : '未通過，可重考' }}（及格 {{ passScore }} 分）</span></p>
      <p v-if="essayDone">申論作答已記錄</p>
      <van-button block type="primary" @click="stage = 'menu'">回考試首頁</van-button>
      <van-button block plain @click="$router.push('/')">回教育平台首頁</van-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { showToast } from 'vant'
import { supabase } from '../lib/supabase'

interface Q { id: number; chapter: string; type: string; stem: string; options: string[]; answer: number[]; explanation: string | null }

const loading = ref(true)
const questions = ref<Q[]>([])
const stage = ref<'menu' | 'quiz' | 'done'>('menu')
const name = ref(localStorage.getItem('exam-name') || '')
const mode = ref('')
const queue = ref<Q[]>([])
const idx = ref(0)
const picked = ref<number[]>([])
const pickedOne = ref<number>(-1)
const fillText = ref('')
const essayText = ref('')
const showResult = ref(false)
const lastCorrect = ref(false)
const correctCount = ref(0)
const scoredTotal = ref(0)
const essayDone = ref(false)
const passScore = ref(60)
const detail = ref<any[]>([])

const current = computed(() => queue.value[idx.value])
const chapters = computed(() => [...new Set(questions.value.map(q => q.chapter))])
const essayCount = computed(() => questions.value.filter(q => q.type === 'essay').length)
const score = computed(() => scoredTotal.value ? Math.round((correctCount.value / scoredTotal.value) * 100) : 0)
const passed = computed(() => score.value >= passScore.value)
const correctText = computed(() => {
  const q = current.value
  if (!q) return ''
  if (q.type === 'fill') return q.options[0] || ''
  return q.answer.map(i => q.options[i]).join('、')
})

function typeLabel(t: string) {
  return ({ single: '單選', multiple: '複選', truefalse: '判斷', fill: '填空', essay: '申論' } as any)[t] || t
}
function shuffle<T>(a: T[]): T[] { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] } return r }
function toggle(i: number) { const p = picked.value.indexOf(i); if (p >= 0) picked.value.splice(p, 1); else picked.value.push(i) }

function begin(list: Q[], m: string) {
  if (!name.value.trim()) { showToast('請先輸入姓名'); return }
  localStorage.setItem('exam-name', name.value.trim())
  queue.value = list; mode.value = m; idx.value = 0
  correctCount.value = 0; scoredTotal.value = list.filter(q => q.type !== 'essay').length
  essayDone.value = false; detail.value = []
  resetAnswer(); stage.value = 'quiz'
}
function resetAnswer() { picked.value = []; pickedOne.value = -1; fillText.value = ''; essayText.value = ''; showResult.value = false }

function startMock() {
  const scored = shuffle(questions.value.filter(q => q.type !== 'essay')).slice(0, 20)
  const essays = questions.value.filter(q => q.type === 'essay')
  begin([...scored, ...essays], 'mock')
}
function startPractice(kind: string) {
  if (kind === 'essay') begin(questions.value.filter(q => q.type === 'essay'), 'essay')
  else if (kind === 'rand') begin(shuffle(questions.value.filter(q => q.type !== 'essay')), 'practice')
  else begin(questions.value.filter(q => q.type !== 'essay'), 'practice')
}
function startChapter(c: string) { begin(questions.value.filter(q => q.chapter === c), 'practice') }

async function submit() {
  const q = current.value
  if (q.type === 'essay') {
    if (!essayText.value.trim()) { showToast('請寫下你的看法'); return }
    await supabase.from('exam_essays').insert({ employee: name.value.trim(), question_id: q.id, chapter: q.chapter, question: q.stem, answer: essayText.value.trim(), mode: mode.value })
    essayDone.value = true; lastCorrect.value = true
  } else if (q.type === 'fill') {
    if (!fillText.value.trim()) { showToast('請輸入答案'); return }
    lastCorrect.value = (q.options[0] || '').trim() === fillText.value.trim()
    if (lastCorrect.value) correctCount.value++
    detail.value.push({ id: q.id, correct: lastCorrect.value })
  } else {
    const mine = q.type === 'multiple' ? [...picked.value].sort() : [pickedOne.value]
    if (mine.includes(-1) || mine.length === 0) { showToast('請選擇答案'); return }
    lastCorrect.value = JSON.stringify(mine) === JSON.stringify([...q.answer].sort())
    if (lastCorrect.value) correctCount.value++
    detail.value.push({ id: q.id, correct: lastCorrect.value })
  }
  showResult.value = true
}

async function next() {
  if (idx.value + 1 < queue.value.length) { idx.value++; resetAnswer(); return }
  stage.value = 'done'
  if (scoredTotal.value > 0) {
    await supabase.from('exam_attempts').insert({ employee: name.value.trim(), mode: mode.value, score: score.value, total: scoredTotal.value, correct: correctCount.value, passed: passed.value, detail: detail.value })
  }
}

onMounted(async () => {
  const { data } = await supabase.from('exam_questions').select('*').order('id')
  questions.value = (data ?? []) as Q[]
  const { data: s } = await supabase.from('exam_settings').select('*').eq('key', 'pass_score').maybeSingle()
  if (s) passScore.value = Number(s.value) || 60
  loading.value = false
})
</script>

<style scoped>
.exam { padding: 16px; max-width: 640px; margin: 0 auto; }
.header { display: flex; align-items: center; justify-content: space-between; }
.header h1 { font-size: 20px; }
.center { text-align: center; padding: 40px 0; color: #888; }
.menu { display: flex; flex-direction: column; gap: 12px; margin-top: 16px; }
.hint { color: #888; font-size: 13px; margin: 0; }
.section-title { font-weight: 600; margin: 8px 0; }
.chapters .van-button { margin: 0 8px 8px 0; }
.quiz { display: flex; flex-direction: column; gap: 14px; margin-top: 16px; }
.progress { color: #666; font-size: 13px; }
.stem { font-size: 17px; font-weight: 600; line-height: 1.6; margin: 0; }
.result { padding: 12px; border-radius: 8px; }
.result.ok { background: #e8f7ee; }
.result.bad { background: #fdecec; }
.explain { color: #555; font-size: 14px; line-height: 1.6; }
.done { text-align: center; display: flex; flex-direction: column; gap: 12px; margin-top: 24px; }
.score { font-size: 44px; font-weight: 800; color: #2563eb; margin: 0; }
</style>
