import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useIndexStore = defineStore('index', () => {
  // state
  const isMobile = ref(false)
  const screenWidth = ref(window.innerWidth)
  const sidebarOpen = ref(true)
  const sidebarCompact = ref(false) // 侧边栏紧凑模式
  
  // 检测是否为移动设备的函数
  function checkIsMobile() {
    const userAgent = navigator.userAgent.toLowerCase()
    const mobileKeywords = ['mobile', 'android', 'iphone', 'ipod', 'ipad', 'windows phone']
    isMobile.value = mobileKeywords.some(keyword => userAgent.includes(keyword))
  }
  
  // 监听窗口大小变化
  function initMobileDetection() {
    // 初始检测
    checkIsMobile()
    
    // 添加窗口大小变化监听
    window.addEventListener('resize', () => {
      screenWidth.value = window.innerWidth
      isMobile.value = window.innerWidth <= 768
      
      // 根据屏幕宽度自动调整侧边栏状态
      if (isMobile.value && sidebarOpen.value) {
        sidebarOpen.value = false
      }
    })
  }
  
  // 切换侧边栏状态
  function toggleSidebar() {
    sidebarOpen.value = !sidebarOpen.value
  }
  
  // 切换侧边栏紧凑模式
  function toggleSidebarCompact() {
    sidebarCompact.value = !sidebarCompact.value
  }

  return {
    isMobile,
    screenWidth,
    sidebarOpen,
    sidebarCompact,
    checkIsMobile,
    initMobileDetection,
    toggleSidebar,
    toggleSidebarCompact
  }
}) 