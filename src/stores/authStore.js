import { defineStore } from 'pinia'
import { ref } from 'vue'
import { authAPI } from '@/api/auth'

export const useAuthStore = defineStore('auth', () => {
  // 用户状态
  const isLoggedIn = ref(false)
  const userInfo = ref(null)
  const token = ref(localStorage.getItem('token') || null)
  
  // 弹窗控制
  const showLogin = ref(false)
  const showRegister = ref(false)

  // 初始化时自动验证token
  const initAuth = async () => {
    if (token.value) {
      try {
        await fetchUserInfo()
      } catch {
        clearAuth()
      }
    }
  }

  // 登录方法
  const login = async (form) => {
    try {
      const res = await authAPI.login(form)
      localStorage.setItem('token', res.data)
      token.value = res.data
      isLoggedIn.value = true
      return await fetchUserInfo()
    } catch (error) {
      clearAuth()
      throw error
    }
  }

  // 注册方法
  const register = async (form) => {
    try {
      return await authAPI.register(form)
    } catch (error) {
      throw error
    }
  }

  // 获取用户信息
  const fetchUserInfo = async () => {
    try {
      const res = await authAPI.getInfo()
      userInfo.value = res.data
      isLoggedIn.value = true
      return res.data
    } catch (error) {
      clearAuth()
      throw error
    }
  }

  // 登出方法
  const logout = () => {
    clearAuth()
  }

  // 清除认证信息
  const clearAuth = () => {
    localStorage.removeItem('token')
    token.value = null
    isLoggedIn.value = false
    userInfo.value = null
  }

  // 立即执行初始化
  initAuth()

  return {
    isLoggedIn,
    userInfo,
    showLogin,
    showRegister,
    login,
    register,
    logout,
    fetchUserInfo
  }
}) 