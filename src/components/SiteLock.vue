<template>
  <div class="lock-screen">
    <div class="lock-card">
      <div class="lock-icon">🔒</div>
      <h1>教育平台</h1>
      <p class="lock-desc">公司內部培訓平台，請輸入密碼登入</p>
      <van-field
        v-model="password"
        type="password"
        placeholder="請輸入密碼"
        clearable
        class="lock-input"
        @keyup.enter="submit"
      />
      <van-button type="primary" round block :loading="checking" @click="submit">
        登入
      </van-button>
      <p v-if="error" class="lock-error">密碼錯誤，請再試一次</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { unlock } from '../lib/auth'

const emit = defineEmits<{ (e: 'unlocked'): void }>()

const password = ref('')
const error = ref(false)
const checking = ref(false)

const submit = () => {
  if (!password.value) return
  checking.value = true
  // 讓 loading 閃一下，避免按鈕看起來沒反應
  setTimeout(() => {
    const role = unlock(password.value)
    checking.value = false
    if (role) {
      error.value = false
      emit('unlocked')
    } else {
      error.value = true
      password.value = ''
    }
  }, 200)
}
</script>

<style scoped>
.lock-screen {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.lock-card {
  background: #fff;
  border-radius: 16px;
  padding: 32px 24px;
  width: 100%;
  max-width: 340px;
  text-align: center;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
}

.lock-icon {
  font-size: 40px;
  margin-bottom: 8px;
}

.lock-card h1 {
  font-size: 22px;
  font-weight: 600;
  color: #333;
}

.lock-desc {
  font-size: 14px;
  color: #999;
  margin: 8px 0 20px;
}

.lock-input {
  margin-bottom: 16px;
  border: 1px solid #e5e5e5;
  border-radius: 8px;
}

.lock-error {
  color: #ee0a24;
  font-size: 13px;
  margin-top: 12px;
}
</style>
