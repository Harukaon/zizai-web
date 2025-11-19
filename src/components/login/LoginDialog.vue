<template>
  <a-modal
    v-model:open="auth.showLogin"
    :width="modalWidth"  
    wrap-class-name="login-dialog"
    :footer="null"
    :closable="false"
    :mask-closable="true"
  >
    <div class="flex flex-col space-y-6 p-2">
      <!-- 标题 -->
      <div class="text-center">
        <h2 class="text-2xl font-bold text-gray-900 dark:text-gray-100">欢迎回来</h2>
        <p class="text-gray-500 dark:text-gray-400 mt-2 text-sm">登录您的账户以继续使用</p>
      </div>
      
      <!-- 登录方式选择 -->
      <div class="flex border-b border-gray-200 dark:border-gray-700">
        <button 
          @click="loginMethod = 'password'" 
          class="py-2 px-4 font-medium text-sm transition duration-150 ease-in-out border-b-2"
          :class="loginMethod === 'password' ? 'border-gray-900 dark:border-gray-100 text-gray-900 dark:text-gray-100' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'"
        >
          密码登录
        </button>
        <button 
          @click="loginMethod = 'code'" 
          class="py-2 px-4 font-medium text-sm transition duration-150 ease-in-out border-b-2"
          :class="loginMethod === 'code' ? 'border-gray-900 dark:border-gray-100 text-gray-900 dark:text-gray-100' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'"
        >
          验证码登录
        </button>
      </div>
      
      <!-- 用户名/邮箱输入 -->
      <div class="space-y-2">
        <label for="username" class="block text-sm font-medium text-gray-700 dark:text-gray-300">
          {{ loginMethod === 'password' ? '用户名/邮箱' : '邮箱' }}
        </label>
        <div class="relative rounded-md shadow-sm">
          <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg v-if="loginMethod === 'password'" class="h-5 w-5 text-gray-500 dark:text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clip-rule="evenodd" />
            </svg>
            <svg v-else class="h-5 w-5 text-gray-500 dark:text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
              <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
            </svg>
          </div>
          <input 
            id="username" 
            v-model="form.username" 
            :type="loginMethod === 'password' ? 'text' : 'email'" 
            class="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-500 dark:focus:ring-gray-400 focus:border-gray-500 dark:focus:border-gray-400 sm:text-sm transition duration-150 ease-in-out bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
            :placeholder="loginMethod === 'password' ? '请输入用户名或邮箱' : '请输入邮箱'"
            @keyup.enter="handleLogin"
          />
        </div>
      </div>
      
      <!-- 密码输入 - 仅在密码登录模式下显示 -->
      <div v-if="loginMethod === 'password'" class="space-y-2">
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
            @keyup.enter="handleLogin"
          />
        </div>
      </div>
      
      <!-- 验证码输入 - 仅在验证码登录模式下显示 -->
      <div v-if="loginMethod === 'code'" class="space-y-2">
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
            @keyup.enter="handleLogin"
          />
          <div class="absolute inset-y-0 right-0 flex items-center">
            <button 
              type="button"
              @click="sendCode"
              :disabled="codeSending || countdown > 0 || !isValidEmail(form.username)"
              class="p-2 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-r-md h-full border-l border-gray-300 dark:border-gray-600 hover:bg-gray-300 dark:hover:bg-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500 dark:focus:ring-gray-400 transition duration-150 ease-in-out text-xs font-medium"
              style="min-width: 60px;"
            >
              <span v-if="codeSending" class="inline-flex items-center">
                <svg class="animate-spin h-3 w-3 mr-1" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                发送中
              </span>
              <span v-else>{{ countdown > 0 ? `${countdown}s` : '发送验证码' }}</span>
            </button>
          </div>
        </div>
      </div>
      
      <!-- 登录按钮 -->
      <div class="pt-4">
        <button 
          @click="handleLogin" 
          :disabled="loading" 
          class="w-full py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gray-900 dark:bg-gray-100 dark:text-gray-900 hover:bg-black dark:hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-700 dark:focus:ring-gray-400 transition duration-150 ease-in-out flex justify-center items-center"
        >
          <span v-if="loading" class="mr-2">
            <svg class="animate-spin h-5 w-5 text-white dark:text-gray-900" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </span>
          <span>{{ loading ? '登录中...' : '登 录' }}</span>
        </button>
      </div>
      
      <!-- 其他操作 -->
      <!-- <div v-if="loginMethod === 'password'" class="flex items-center justify-between text-xs text-gray-500">
        <div class="flex items-center">
          <input id="remember-me" type="checkbox" class="h-4 w-4 text-gray-700 focus:ring-gray-500 border-gray-300 rounded">
          <label for="remember-me" class="ml-2 block">记住我</label>
        </div>
        <div>
          <a href="#" class="text-gray-700 hover:text-gray-900 hover:underline">忘记密码?</a>
        </div>
      </div> -->
    </div>
    
    <!-- 底部操作区 -->
    <div class="mt-6 border-t border-gray-200 dark:border-gray-700 pt-4 flex justify-between">
      <button 
        @click="auth.showLogin = false" 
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
        @click.prevent="switchToRegister"
      >
        没有账号？立即注册
      </a>
    </div>
    
    <!-- 添加服务条款与隐私政策链接 -->
    <div class="mt-4 text-xs text-center text-gray-500 dark:text-gray-400">
      <p>登录即表示您同意我们的<a href="/terms.html" target="_blank" class="text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:underline">服务条款</a>和<a href="/privacy.html" target="_blank" class="text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:underline">隐私政策</a></p>
    </div>
  </a-modal>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import { useIndexStore } from '@/stores/index'
import { authAPI } from '@/api/auth'
import { message } from 'ant-design-vue'

const auth = useAuthStore()
const indexStore = useIndexStore()
const loading = ref(false)
const codeSending = ref(false) // 新增：验证码发送状态
const loginMethod = ref('password') // 默认密码登录
const form = ref({ username: '', password: '', code: '' })
const countdown = ref(0)

// 计算属性，根据是否为移动端返回不同宽度
const modalWidth = computed(() => {
  return indexStore.isMobile ? '90%' : '448px'; 
});

// 验证邮箱格式
const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

// 发送验证码
const sendCode = async () => {
  if (!isValidEmail(form.value.username)) {
    message.warning('请输入正确的邮箱格式')
    return
  }
  
  try {
    codeSending.value = true // 使用专门的发送状态
    const res = await authAPI.sendLoginCode(form.value.username)
    message.success(res.data||'验证码已发送到您的邮箱')
    
    // 开始倒计时
    countdown.value = 60
    const timer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        clearInterval(timer)
      }
    }, 1000)
  } catch (err) {
    message.error(err.response?.data?.msg || '验证码发送失败')
  } finally {
    codeSending.value = false // 恢复发送状态
  }
}

const handleLogin = async () => {
  // 验证码登录
  if (loginMethod.value === 'code') {
    if (!isValidEmail(form.value.username) || !form.value.code) {
      message.warning('请输入邮箱和验证码')
      return
    }
    
    try {
      loading.value = true
      const loginData = {
        email: form.value.username,
        code: form.value.code
      }
      
      await auth.login(loginData)
      message.success('欢迎回来')
      auth.showLogin = false
      form.value = { username: '', password: '', code: '' } // 清空表单
      // 等待500ms后刷新页面
      setTimeout(() => {
        window.location.reload()
      }, 500)
    } catch (err) {
      // message.error(err.response?.data?.msg || '登录失败')
    } finally {
      loading.value = false
    }
    return
  }
  
  // 密码登录
  if (!form.value.username || !form.value.password) {
    message.warning('请输入用户名/邮箱和密码')
    return
  }
  
  try {
    loading.value = true
    // 判断输入是否为邮箱格式
    const isEmail = isValidEmail(form.value.username)
    
    // 构造登录数据，根据输入格式决定使用username还是email字段
    const loginData = {
      password: form.value.password
    }
    
    if (isEmail) {
      loginData.email = form.value.username
    } else {
      loginData.username = form.value.username
    }
    
    await auth.login(loginData)
    message.success('欢迎回来')
    auth.showLogin = false
    form.value = { username: '', password: '', code: '' } // 清空表单
    // 等待500ms后刷新页面
    setTimeout(() => {
      window.location.reload()
    }, 500)
  } catch (err) {
    // message.error(err.response?.data?.msg || '登录失败')
  } finally {
    loading.value = false
  }
}

// 切换到注册对话框
const switchToRegister = () => {
  auth.showLogin = false
  setTimeout(() => {
    auth.showRegister = true
  }, 100)
}
</script>

<style scoped>
/* 仅保留 body 的 padding 调整 */
/* .login-dialog :deep(.ant-modal-body) {
  padding: 24px;
} */

/* 移除其他针对 Ant Design Modal 的样式 */

</style>