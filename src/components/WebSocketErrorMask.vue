<template>
  <Teleport to="body">
    <div v-if="show" 
         class="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 transition-opacity duration-300"
         :class="[show ? 'opacity-100' : 'opacity-0 pointer-events-none']">
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-8 max-w-md mx-4 transform transition-transform duration-300"
           :class="[show ? 'scale-100' : 'scale-95']">
        
        <div class="text-center">
          <!-- 错误图标 -->
          <div class="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100 mb-6">
            <svg class="h-10 w-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          
          <h3 class="text-xl font-medium text-gray-900 dark:text-gray-100 mb-2">
            服务器连接中断
          </h3>
          
          <p class="text-gray-500 dark:text-gray-400 mb-4">
            抱歉，多次尝试连接服务器失败，可能是网络问题或服务器暂时不可用。
          </p>
          
          <div class="mt-4 px-4 py-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <p class="text-gray-600 dark:text-gray-300 text-sm flex items-center justify-center">
              <svg class="w-5 h-5 mr-2 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {{ wsStore.connecting ? '正在尝试重新连接...' : '与服务器的连接已断开' }}
            </p>
          </div>
          
          <button 
            @click="handleRefreshPage" 
            class="mt-6 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            刷新页面
          </button>
          
          <p class="mt-6 text-sm text-gray-400 dark:text-gray-500">
            如问题持续存在，请联系管理员
          </p>
        </div>
        
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, onMounted, watch, computed, onUnmounted } from 'vue';
import { connectWebSocket } from '@/websocket';
import { useWebSocketStore } from '@/websocket/store';
import { useAuthStore } from '@/stores/authStore';

const wsStore = useWebSocketStore();
const authStore = useAuthStore();
const show = ref(false);
let showErrorTimer = null; // 用于控制延迟显示的定时器

// 计算属性：判断是否显示错误蒙版
// 条件：用户已登录 且 WebSocket存在连接错误
// 注意：由于我们更新了重连逻辑，现在只有在多次重连失败后才会设置hasError
const shouldShowError = computed(() => {
  return authStore.isLoggedIn && wsStore.hasError;
});

// 监听计算属性变化
watch(shouldShowError, (shouldShow) => {
  // 清除之前的定时器
  if (showErrorTimer) {
    clearTimeout(showErrorTimer);
    showErrorTimer = null;
  }
  
  if (shouldShow) {
    // 设置3秒延迟显示
    showErrorTimer = setTimeout(() => {
      show.value = true;
    }, 3000);
  } else {
    // 立即隐藏
    show.value = false;
  }
});

// 处理刷新页面
const handleRefreshPage = () => {
  // 刷新页面
  window.location.reload(true);
};

onMounted(() => {
  // 初始检查，同样添加延迟
  if (shouldShowError.value) {
    showErrorTimer = setTimeout(() => {
      show.value = true;
    }, 3000);
  }
});

// 组件卸载时清除定时器
onUnmounted(() => {
  if (showErrorTimer) {
    clearTimeout(showErrorTimer);
    showErrorTimer = null;
  }
});
</script> 