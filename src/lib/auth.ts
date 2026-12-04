// 簡易雙角色密碼鎖
// 員工：只能讀取課程；管理員：全部權限（含管理後台）
// 密碼由 Vercel 環境變數提供（VITE_EMPLOYEE_PASSWORD / VITE_ADMIN_PASSWORD），
// 未設定環境變數時不鎖定（方便本地開發）。

export type Role = 'employee' | 'admin'

const ROLE_KEY = 'edu-role'

const employeePassword = (import.meta.env.VITE_EMPLOYEE_PASSWORD as string | undefined) || ''
const adminPassword = (import.meta.env.VITE_ADMIN_PASSWORD as string | undefined) || ''

export const isLockEnabled = () => employeePassword !== '' || adminPassword !== ''

export function getRole(): Role | null {
  const role = sessionStorage.getItem(ROLE_KEY)
  if (role === 'admin' || role === 'employee') return role
  return null
}

export function isAdmin(): boolean {
  return getRole() === 'admin'
}

/** 輸入密碼，回傳對應角色；密碼錯誤回傳 null */
export function unlock(password: string): Role | null {
  if (adminPassword !== '' && password === adminPassword) {
    sessionStorage.setItem(ROLE_KEY, 'admin')
    return 'admin'
  }
  if (employeePassword !== '' && password === employeePassword) {
    sessionStorage.setItem(ROLE_KEY, 'employee')
    return 'employee'
  }
  return null
}

/** 重新上鎖（清除本次登入身分） */
export function lock() {
  sessionStorage.removeItem(ROLE_KEY)
}
