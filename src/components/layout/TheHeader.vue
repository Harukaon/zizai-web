<template>
  <div :class="[
    'h-full border-b flex items-center transition-all duration-300',
    isHomePage 
      ? 'bg-white/20 dark:bg-gray-800/40 border-gray-200/20 dark:border-gray-700/10' 
      : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 shadow-md'
  ]">
    <div class="container mx-auto px-4 sm:px-6 flex items-center justify-between w-full">
      <!-- Logo -->
      <div class="flex items-center shrink-0">
        <span class="text-xl font-bold text-gray-800 dark:text-gray-200">
          <span class="flex items-center">
            <img :src="isDark ? '/zizai-drak.png' : '/zizai.png'" alt="字在AI" class="w-8 h-8 mr-2" />
            字在AI
          </span>
        </span>
      </div>

      <!-- 右侧操作区 -->
      <div class="flex items-center flex-nowrap">
        <!-- 暗色模式切换 -->
        <button 
          @click="toggleDarkMode"
          class="p-2 rounded-lg hover:bg-gray-100/70 dark:hover:bg-gray-700/70 
                 text-gray-600 dark:text-gray-400 transition-all min-w-[40px] shrink-0"
        >
          <Icon v-if="isDark" icon="tabler:sun" class="text-xl w-5 h-5" />
          <Icon v-else icon="tabler:moon" class="text-xl w-5 h-5" />
        </button>

        <!-- 登录状态 -->
        <div v-if="auth.isLoggedIn" class="flex items-center ml-2">
          <div class="flex items-center group relative">
          
            <span class="text-gray-700 dark:text-gray-300 text-sm whitespace-nowrap">
              {{ auth.userInfo?.username || '用户' }}
            </span>
            
            <!-- 下拉菜单 -->
            <div class="absolute top-full right-0 mt-2 w-32 bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity border border-gray-100 dark:border-gray-700/30">
              <button 
                @click="auth.logout()"
                class="w-full px-4 py-2 text-left hover:bg-gray-100/70 dark:hover:bg-gray-700/70 text-sm text-gray-700 dark:text-gray-300"
              >
                退出登录
              </button>
            </div>
          </div>
        </div>

        <!-- 未登录状态 -->
        <div v-else class="flex items-center ml-2 sm:ml-4">
          <button 
            @click="auth.showLogin = true"
            class="px-2 sm:px-4 py-2 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors text-sm whitespace-nowrap shrink-0"
          >
            登录
          </button>
          <button 
            @click="auth.showRegister = true"
            class="ml-2 px-2 sm:px-4 py-2 bg-gray-800 dark:bg-gray-700 text-white rounded-md hover:bg-gray-700 dark:hover:bg-gray-600 transition-colors text-sm whitespace-nowrap shrink-0"
          >
            立即体验
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
// import { Moon, Sunny } from '@element-plus/icons-vue'
import { Icon } from "@iconify/vue";
// 不再导入Ant Design图标
// import { SunFilled, MoonFilled } from '@ant-design/icons-vue'

const auth = useAuthStore()
const route = useRoute()
const isDark = ref(false)

// 不再需要这些变量
// const SunnyIcon = SunFilled
// const MoonIcon = MoonFilled

// 计算属性：判断是否在首页
const isHomePage = computed(() => {
  return route.path === '/'
})

// 初始化暗色模式状态
onMounted(() => {
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark') {
    isDark.value = true;
    document.documentElement.classList.add('dark');
  } else {
    isDark.value = false;
    document.documentElement.classList.remove('dark');
    // 如果本地没有存储或存储的是light，则强制设置为light
    localStorage.setItem('theme', 'light');
  }
})

// 切换暗色模式
const toggleDarkMode = () => {
  isDark.value = !isDark.value
  if (isDark.value) {
    document.documentElement.classList.add('dark')
    localStorage.setItem('theme', 'dark')
  } else {
    document.documentElement.classList.remove('dark')
    localStorage.setItem('theme', 'light')
  }
}
</script> 