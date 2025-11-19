import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { notificationAPI } from '@/api/notification'
import { useAuthStore } from './authStore' // 导入认证 store
import { message } from 'ant-design-vue'

export const useNotificationStore = defineStore('notification', () => {
  const unreadCount = ref(0)
  const loading = ref(false)
  const authStore = useAuthStore() // 获取认证 store 实例

  // 获取未读数量
  const fetchUnreadCount = async () => {
    // 只有在登录状态下才获取
    if (!authStore.isLoggedIn) {
      unreadCount.value = 0 // 未登录则重置为0
      return
    }
    
    loading.value = true
    try {
      const res = await notificationAPI.getUnreadCount()
      if (res.code === 200) {
        unreadCount.value = res.data || 0
      } else {
        // 不提示错误，避免干扰用户
        console.error('获取未读通知数量失败:', res.msg)
        unreadCount.value = 0 // 获取失败也设置为0
      }
    } catch (error) {
      console.error('获取未读通知数量异常:', error)
      unreadCount.value = 0 // 异常也设置为0
    } finally {
      loading.value = false
    }
  }

  // 监听登录状态变化
  watch(() => authStore.isLoggedIn, (isLoggedIn) => {
    if (isLoggedIn) {
      fetchUnreadCount() // 登录后获取数量
    } else {
      unreadCount.value = 0 // 退出登录后重置
    }
  }, { immediate: true }) // 立即执行一次，处理初始化状态

  // 手动减少未读计数（例如，在标记已读后调用）
  const decrementUnreadCount = (count = 1) => {
    unreadCount.value = Math.max(0, unreadCount.value - count)
  }

  // 手动增加未读计数（例如，通过 WebSocket 接收到新通知）
  const incrementUnreadCount = (count = 1) => {
    unreadCount.value += count
  }
  
  // 清空未读计数（例如，全部标记已读后调用）
  const clearUnreadCount = () => {
    unreadCount.value = 0
  }

  return {
    unreadCount,
    loading,
    fetchUnreadCount,
    decrementUnreadCount,
    incrementUnreadCount,
    clearUnreadCount
  }
}) 