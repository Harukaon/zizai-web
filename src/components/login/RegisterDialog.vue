<template>
  <a-modal 
    v-model:open="auth.showRegister" 
    :width="modalWidth"
    wrap-class-name="register-dialog"
    :footer="null"
    :closable="false"
    :mask-closable="true"
  >
    <div class="flex flex-col space-y-4 p-2">
      <!-- 标题 -->
      <div class="text-center">
        <h2 class="text-2xl font-bold text-gray-900 dark:text-gray-100">创建账户</h2>
        <p class="text-gray-500 dark:text-gray-400 mt-2 text-sm">注册成为我们的新用户</p>
      </div>
      
      <!-- 用户名输入 -->
      <div class="space-y-2">
        <label for="username" class="block text-sm font-medium text-gray-700 dark:text-gray-300">用户名</label>
        <div class="relative rounded-md shadow-sm">
          <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg class="h-5 w-5 text-gray-500 dark:text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clip-rule="evenodd" />
            </svg>
          </div>
          <input 
            id="username" 
            v-model="form.username" 
            type="text" 
            class="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-500 dark:focus:ring-gray-400 focus:border-gray-500 dark:focus:border-gray-400 sm:text-sm transition duration-150 ease-in-out bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
            placeholder="请输入用户名"
          />
        </div>
      </div>
      
      <!-- 邮箱输入 -->
      <div class="space-y-2">
        <label for="email" class="block text-sm font-medium text-gray-700 dark:text-gray-300">邮箱</label>
        <div class="relative rounded-md shadow-sm">
          <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg class="h-5 w-5 text-gray-500 dark:text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M14.243 5.757a6 6 0 10-.986 9.284 1 1 0 111.087 1.678A8 8 0 1118 10a3 3 0 01-4.8 2.401A4 4 0 1114 10a1 1 0 102 0c0-1.537-.586-3.07-1.757-4.243zM12 10a2 2 0 10-4 0 2 2 0 004 0z" clip-rule="evenodd" />
            </svg>
          </div>
          <input 
            id="email" 
            v-model="form.email" 
            type="email" 
            class="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-500 dark:focus:ring-gray-400 focus:border-gray-500 dark:focus:border-gray-400 sm:text-sm transition duration-150 ease-in-out bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
            placeholder="请输入邮箱"
          />
          <div class="absolute inset-y-0 right-0 flex items-center">
            <button 
              type="button" 
              @click="sendVerificationCode"
              :disabled="codeSending || cooldown > 0"
              class="p-2 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-r-md h-full border-l border-gray-300 dark:border-gray-600 hover:bg-gray-300 dark:hover:bg-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500 dark:focus:ring-gray-400 transition duration-150 ease-in-out text-xs font-medium"
              style="min-width: 90px;"
            >
              {{ cooldown > 0 ? `${cooldown}秒后重发` : codeSending ? '发送中...' : '获取验证码' }}
            </button>
          </div>
        </div>
      </div>
      
      <!-- 验证码输入 -->
      <div class="space-y-2">
        <label for="code" class="block text-sm font-medium text-gray-700 dark:text-gray-300">验证码</label>
        <div class="relative rounded-md shadow-sm">
          <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg class="h-5 w-5 text-gray-500 dark:text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M18 8a6 6 0 01-7.743 5.743L10 14l-1 1-1 1H6v-1l1-1 1-1-1.243-.243A6 6 0 1118 8zm-6-4a1 1 0 10-2 0v1H9a1 1 0 000 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V4z" clip-rule="evenodd" />
            </svg>
          </div>
          <input 
            id="code" 
            v-model="form.code" 
            type="text" 
            class="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-500 dark:focus:ring-gray-400 focus:border-gray-500 dark:focus:border-gray-400 sm:text-sm transition duration-150 ease-in-out bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
            placeholder="请输入验证码"
          />
        </div>
      </div>
      
      <!-- 密码输入 -->
      <div class="space-y-2">
        <label for="password" class="block text-sm font-medium text-gray-700 dark:text-gray-300">密码</label>
        <div class="relative rounded-md shadow-sm">
          <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg class="h-5 w-5 text-gray-500 dark:text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clip-rule="evenodd" />
            </svg>
          </div>
          <input 
            id="password" 
            v-model="form.password" 
            type="password" 
            class="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-500 dark:focus:ring-gray-400 focus:border-gray-500 dark:focus:border-gray-400 sm:text-sm transition duration-150 ease-in-out bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
            placeholder="请输入密码"
            @keyup.enter="handleRegister"
          />
        </div>
      </div>
      
      <!-- 注册按钮 -->
      <div class="pt-4">
        <button 
          @click="handleRegister" 
          :disabled="loading" 
          class="w-full py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gray-900 dark:bg-gray-100 dark:text-gray-900 hover:bg-black dark:hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-700 dark:focus:ring-gray-400 transition duration-150 ease-in-out flex justify-center items-center"
        >
          <span v-if="loading" class="mr-2">
            <svg class="animate-spin h-5 w-5 text-white dark:text-gray-900" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </span>
          <span>{{ loading ? '注册中...' : '注 册' }}</span>
        </button>
      </div>
      
      <!-- 用户协议提示 -->
      <div class="text-xs text-gray-500 dark:text-gray-400 text-center">
        <p>注册即表示您同意我们的<a href="/terms.html" target="_blank" class="text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:underline">服务条款</a>和<a href="/privacy.html" target="_blank" class="text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:underline">隐私政策</a></p>
      </div>
    </div>
    
    <!-- 底部操作区 -->
    <div class="mt-6 border-t border-gray-200 dark:border-gray-700 pt-4 flex justify-between">
      <button 
        @click="auth.showRegister = false" 
        class="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 text-sm font-medium transition duration-150 ease-in-out flex items-center"
      >
        <svg class="h-4 w-4 mr-1" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
        取消
      </button>
      <a 
        href="#" 
        class="text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 text-sm font-medium hover:underline transition duration-150 ease-in-out"
        @click.prevent="switchToLogin"
      >
        已有账号？立即登录
      </a>
    </div>
  </a-modal>
</template>

<script setup>
import { ref, computed, onUnmounted } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import { useIndexStore } from '@/stores/index'
import { message } from 'ant-design-vue'
import { authAPI } from '@/api/auth'

const auth = useAuthStore()
const indexStore = useIndexStore()
const loading = ref(false)
const form = ref({ 
  username: '', 
  password: '', 
  email: '', 
  code: '' 
})

// 验证码相关状态
const codeSending = ref(false)
const cooldown = ref(0)
const cooldownTimer = ref(null)

// 计算属性，根据是否为移动端返回不同宽度
const modalWidth = computed(() => {
  return indexStore.isMobile ? '90%' : '448px'; 
});

// 发送验证码
const sendVerificationCode = async () => {
  // 邮箱格式验证
  if (!form.value.email) {
    message.warning('请输入邮箱')
    return
  }
  
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailPattern.test(form.value.email)) {
    message.warning('请输入正确的邮箱格式')
    return
  }
  
  try {
    codeSending.value = true
    // 使用authAPI发送验证码请求
    const res = await authAPI.sendCode(form.value.email)
    message.success(res.data||'验证码已发送到您的邮箱')
    
    // 开始倒计时
    cooldown.value = 60
    cooldownTimer.value = setInterval(() => {
      cooldown.value--
      if (cooldown.value <= 0) {
        clearInterval(cooldownTimer.value)
      }
    }, 1000)
  } catch (err) {
    // message.error(err.response?.data?.msg || '验证码发送失败')
  } finally {
    codeSending.value = false
  }
}

const handleRegister = async () => {
  if (!form.value.username || !form.value.password) {
    message.warning('请输入用户名和密码')
    return
  }
  
  if (!form.value.email) {
    message.warning('请输入邮箱')
    return
  }
  
  if (!form.value.code) {
    message.warning('请输入验证码')
    return
  }
  
  try {
    loading.value = true
    await auth.register(form.value)
    message.success('注册成功')
    auth.showRegister = false
    
    // 自动登录
    await auth.login({
      username: form.value.username,
      password: form.value.password
    })
    
    // 清空表单
    form.value = { 
      username: '', 
      password: '', 
      email: '', 
      code: '' 
    }
    
    // 等待500ms后刷新页面
    setTimeout(() => {
      window.location.reload()
    }, 500)
  } catch (err) {
    message.error(err.response?.data?.msg || '注册失败')
  } finally {
    loading.value = false
  }
}

// 切换到登录对话框
const switchToLogin = () => {
  auth.showRegister = false
  setTimeout(() => {
    auth.showLogin = true
  }, 100)
}

// 组件卸载时清除定时器
onUnmounted(() => {
  if (cooldownTimer.value) {
    clearInterval(cooldownTimer.value)
  }
})
</script>

<style scoped>
/* 移除针对 Element Dialog 的样式 */
.register-dialog :deep(.ant-modal-body) {
  padding: 24px;
}

.register-dialog :deep(.el-dialog__header) {
  display: none;
}

.register-dialog :deep(.el-dialog) {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  background-color: #ffffff;
  background-image: 
    linear-gradient(rgba(255, 255, 255, 0.8), rgba(255, 255, 255, 0.8)),
    url("data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M11 18c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm48 25c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm-43-7c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm63 31c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM34 90c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm56-76c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM12 86c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm28-65c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm23-11c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-6 60c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm29 22c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zM32 63c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm57-13c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-9-21c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM60 91c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM35 41c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM12 60c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2z' fill='%23505050' fill-opacity='0.04' fill-rule='evenodd'/%3E%3C/svg%3E");
}
</style> 