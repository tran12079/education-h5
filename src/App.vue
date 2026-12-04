<script setup lang="ts">
import { ref } from 'vue'
import SiteLock from './components/SiteLock.vue'
import { getRole, isLockEnabled } from './lib/auth'

// 未設定密碼就不鎖定（方便本地開發）；有設定密碼且本次尚未登入就顯示密碼畫面
const unlocked = ref(!isLockEnabled() || getRole() !== null)

const onUnlocked = () => {
  unlocked.value = true
}
</script>

<template>
  <SiteLock v-if="!unlocked" @unlocked="onUnlocked" />
  <router-view v-else />
</template>

<style>
/* 全局樣式重置 */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  height: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

#app {
  height: 100vh;
  overflow-x: hidden;
}
</style>
