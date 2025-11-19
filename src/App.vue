<script setup>
import { ref, onMounted, onUnmounted, computed, provide, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { ConfigProvider, theme } from 'ant-design-vue'
const { darkAlgorithm, defaultAlgorithm } = theme
import TheHeader from '@/components/layout/TheHeader.vue'
import TheSidebar from '@/components/layout/TheSidebar.vue'
import LoginDialog from '@/components/login/LoginDialog.vue'
import RegisterDialog from '@/components/login/RegisterDialog.vue'
import { useIndexStore } from '@/stores/index'
import WebSocketErrorMask from '@/components/WebSocketErrorMask.vue'
import MembershipDialog from '@/components/payment/MembershipDialog.vue'
import PaymentDialog from '@/components/payment/PaymentDialog.vue'
import AuroraBackground from "@/components/ui/AuroraBackground.vue"
import GuideModal from '@/components/ui/GuideModal.vue'
import { useAuthStore } from '@/stores/authStore'
import { connectWebSocket } from './websocket'
import { useWebSocketStore } from './websocket/store'

const route = useRoute()
const viewportHeight = ref(window.innerHeight)
const indexStore = useIndexStore()
const authStore = useAuthStore()
const guideModalRef = ref(null)

// 检测暗色模式
const isDark = ref(document.documentElement.classList.contains('dark'))

// 更新视口高度
const updateViewportHeight = () => {
  viewportHeight.value = window.innerHeight
}

// 监听暗色模式变化
const setupDarkModeObserver = () => {
  const observer = new MutationObserver(() => {
    isDark.value = document.documentElement.classList.contains('dark')
  })
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return observer
}

// 计算Ant Design使用的主题算法
const antdTheme = computed(() => ({
  algorithm: isDark.value ? darkAlgorithm : defaultAlgorithm,
  token: {
    colorPrimary: '#1677ff', // 恢复为 Ant Design 默认蓝色
    colorSuccess: '#52c41a',
    colorWarning: '#faad14',
    colorError: '#ff4d4f',
    colorInfo: '#1677ff', // 恢复为 Ant Design 默认蓝色
    borderRadius: 6,
  }
}))

// 全局提供暗色模式状态
provide('isDark', isDark)

// 处理页面可见性变化
const handleVisibilityChange = () => {
  if (document.visibilityState === 'visible' && authStore.isLoggedIn) {
    // 当页面从隐藏变为可见时，检查WebSocket连接状态
    const wsStore = useWebSocketStore();
    if (!wsStore.isConnected && !wsStore.isConnecting) {
      console.log('页面恢复可见，检查WebSocket连接');
      connectWebSocket().catch(error => {
        console.error('可见性检查后连接失败:', error);
        // 连接失败由内部重连机制处理
      });
    }
  }
};

onMounted(() => {
  updateViewportHeight()
  window.addEventListener('resize', updateViewportHeight)
  window.addEventListener('visibilitychange', handleVisibilityChange)
  indexStore.initMobileDetection()
  const observer = setupDarkModeObserver()
  
  // 输出品牌ASCII艺术字
  console.log(`
░▒▓████████▓▒░ 
       ░▒▓█▓▒░ 
     ░▒▓██▓▒░  
   ░▒▓██▓▒░    
 ░▒▓██▓▒░      
░▒▓█▓▒░        
░▒▓████████▓▒░ 
               
               
`)
  
  return () => {
    observer.disconnect()
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', updateViewportHeight)
  window.removeEventListener('visibilitychange', handleVisibilityChange)
})

// 监听路由变化和登录状态，显示引导
watch(
  [() => route.path, () => authStore.isLoggedIn, () => authStore.userInfo],
  () => {
    // 检查是否需要显示引导：
    // 1. 用户已登录
    // 2. 不在根路径
    // 3. 用户未查看过引导
    if (
      authStore.isLoggedIn && 
      route.path !== '/' && 
      authStore.userInfo && 
      authStore.userInfo.seenGuide === 0
    ) {
      // 使用nextTick确保组件已经渲染
      nextTick(() => {
        if (guideModalRef.value) {
          guideModalRef.value.showGuide()
        }
      })
    }
  },
  { immediate: true }
)
</script>

<template>
  <ConfigProvider :theme="antdTheme">
  <div class="app-container flex flex-col w-full relative" :style="{ height: viewportHeight + 'px' }">
    <!-- SEO H1标签 -->
    <h1 class="seo-h1">字在AI - 专业的AI写作助手，提供智能写作、文章创作、小说写作、内容优化等全方位AI写作服务，让创作更轻松</h1>
    
    <!-- 全局背景 - 仅在根路径显示 -->
    <!-- <div class="fixed inset-0 -z-10" v-if="route.path === '/'">
      <AuroraBackground />
    </div> -->
    
    <!-- 头部 -->
    <TheHeader v-if="route.meta.showHeader" class="!h-[64px] z-[20] flex-shrink-0" />
    <div class="flex flex-1  w-full min-h-0"> <!-- 添加 min-h-0 -->
      <!-- 侧边栏 -->
      <TheSidebar v-if="route.meta.showSidebar" 
                  class="transition-all duration-300 ease-in-out"
                  :class="indexStore.sidebarCompact ? 'w-16' : 'w-60'" />
      <!-- 内容区 -->
      <div class="flex-1 flex flex-col dark:bg-gray-900   w-full min-h-0"> <!-- 添加 min-h-0 -->
        <div class="flex-1 w-full h-full  overflow-auto">   
          <router-view ></router-view>
        </div>
        <!-- 底部 -->
        <div v-if="route.meta.showFooter" class="h-16">底部</div>
      </div>
    </div>

    <!-- 全局弹窗 -->
    <LoginDialog />
    <RegisterDialog />
    <WebSocketErrorMask />
    <MembershipDialog />
    <PaymentDialog />
    <GuideModal ref="guideModalRef" />
  </div>
  </ConfigProvider>
</template>

<style>
.app-container {
  display: flex;
}

body {
  margin: 0;
  padding: 0;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
}

/* SEO H1标签样式 */
.seo-h1 {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* 添加全局滚动条样式 */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
  
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background-color: rgb(184, 184, 184);
  border-radius: 6px;
}

::-webkit-scrollbar-thumb:hover {
  background-color: rgb(184, 184, 184);
}

/* Firefox 滚动条样式 */
* {
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 0, 0, 0.041) transparent;
  
}
</style>
