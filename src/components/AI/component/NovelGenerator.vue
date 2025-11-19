<template>
  
  <div class="w-[280px] h-[220px] flex flex-col" v-if="!showResult">
    <!-- 头部 -->
    <div class="text-base font-bold text-gray-800 mb-2">
      AI小说生成器
    </div>

    <!-- 主体内容 -->
    <div class="flex-1 space-y-2">
      <!-- 风格要求 -->
      <div class="space-y-1">
        <div 
          class="flex items-center justify-between cursor-pointer p-1.5 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
          @click="toggleStyle"
        >
          <div class="flex items-center gap-2">
            <span class="text-sm text-gray-700">风格要求 （可选）</span>
            <span class="text-xs text-gray-400" v-if="style.length > 0">
              {{ style.length }}/100
            </span>
          </div>
          <svg 
            class="w-3.5 h-3.5 text-gray-500 transition-transform duration-200"
            :class="{ 'rotate-180': showStyle }"
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
        <div 
          v-show="showStyle" 
          class="transition-all duration-200"
        >
          <textarea
            v-model="style"
            maxlength="100"
            class="w-full h-16 p-1.5 text-sm border rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-transparent resize-none"
            placeholder="请输入风格要求（最多100字）"
          ></textarea>
        </div>
      </div>

      <!-- 额外要求 -->
      <div class="space-y-1">
        <div 
          class="flex items-center justify-between cursor-pointer p-1.5 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
          @click="toggleExtra"
        >
          <div class="flex items-center gap-2">
            <span class="text-sm text-gray-700">额外要求 （可选）</span>
            <span class="text-xs text-gray-400" v-if="extraRequirements.length > 0">
              {{ extraRequirements.length }}/200
            </span>
          </div>
          <svg 
            class="w-3.5 h-3.5 text-gray-500 transition-transform duration-200"
            :class="{ 'rotate-180': showExtra }"
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
        <div 
          v-show="showExtra" 
          class="transition-all duration-200"
        >
          <textarea
            v-model="extraRequirements"
            maxlength="200"
            class="w-full h-16 p-1.5 text-sm border rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-transparent resize-none"
            placeholder="请输入额外要求（最多200字）"
          ></textarea>
        </div>
      </div>
    </div>

    <!-- 底部状态和按钮 -->
    <div class="h-12 flex items-center justify-between">
      <span class="text-xs text-gray-500" v-if="loading">生成中...</span>
      <span class="text-xs text-red-500" v-if="error">{{ error }}</span>
      
      <!-- 生成按钮 -->
      <button
        @click="handleGenerate"
        :disabled="loading"
        class="relative w-auto h-10 px-4 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-lg ml-auto flex items-center gap-2"
        :class="{ 'cursor-wait': loading }"
      >
        <div class="absolute inset-0.5 bg-white/10 rounded-[8px]"></div>

        <!-- 加载状态图标 -->
        <div v-if="loading" class="relative z-10 flex items-center gap-2">
          <svg class="w-4 h-4 text-white animate-spin" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span class="text-white text-sm font-medium">生成中...</span>
        </div>

        <!-- 正常状态图标 -->
        <div v-else class="relative z-10 flex items-center gap-2">
          <svg
            class="w-4 h-4 text-white"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M13 10V3L4 14h7v7l9-11h-7z"
            />
          </svg>
          <span class="text-white text-sm font-medium">生成</span>
        </div>
      </button>
    </div>
  </div>
   <div class="w-[480px] h-[620px] flex flex-col overflow-auto space-y-3 p-3" v-else>
      <!-- 标题 -->
      <div class="text-lg font-bold text-gray-800">
        {{ response.data.title }}
      </div>

      <!-- 类型 -->
      <div class="text-sm text-gray-600">
        类型: {{ response.data.type}}
      </div>

      <!-- 描述 -->
      <div class="text-sm text-gray-700">
        <div class="font-medium mb-1">描述:</div>
        <p class="leading-relaxed">{{ response.data.description }}</p>
      </div>

      <!-- 大纲 -->
      <div class="text-sm text-gray-700">
        <div class="font-medium mb-1">大纲:</div>
        <p class="leading-relaxed">{{ response.data.outline }}</p>
      </div>

      <div class="flex items-center justify-between">
        <div class="text-sm text-gray-600">AI生成的内容属于泛型，请加入自己精彩的想法！</div>
        <button class="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors">
          填写
        </button>
      </div>
   </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { aiAPI } from '@/api/ai'

// 状态控制
const showStyle = ref(false)
const showExtra = ref(false)
const loading = ref(false)
const error = ref('')

// 表单数据
const style = ref('')
const extraRequirements = ref('')

// 切换显示状态
const toggleStyle = () => {
  if (!showStyle.value) {
    showExtra.value = false // 关闭另一个
  }
  showStyle.value = !showStyle.value
}

const toggleExtra = () => {
  if (!showExtra.value) {
    showStyle.value = false // 关闭另一个
  }
  showExtra.value = !showExtra.value
}

// 监听内容长度
watch(style, (newVal) => {
  if (newVal.length > 100) {
    style.value = newVal.slice(0, 100)
  }
})

watch(extraRequirements, (newVal) => {
  if (newVal.length > 200) {
    extraRequirements.value = newVal.slice(0, 200)
  }
})

const showResult = ref(false)
const response = ref('')
// 处理生成请求
const handleGenerate = async () => {
  // 防重复提交检查
  if (loading.value) {
    console.warn('生成正在进行中，忽略重复请求')
    return
  }

  try {
    loading.value = true
    error.value = ''

    console.log('开始生成小说信息...')

    // 构建请求数据
    const data = {
      ...(style.value && { style: style.value }),
      ...(extraRequirements.value && { extraRequirements: extraRequirements.value })
    }

    // 调用API
    response.value = await aiAPI.generateNovelInfo(data)
    showResult.value = true

    console.log('小说信息生成成功')

  } catch (err) {
    console.error('生成失败:', err)

    // 根据错误类型提供不同的提示
    if (err.code === 'NETWORK_ERROR') {
      error.value = '网络连接失败，请检查网络后重试'
    } else if (err.code === 'TIMEOUT') {
      error.value = '生成超时，请稍后重试'
    } else if (err.response?.status === 429) {
      error.value = '请求过于频繁，请稍后再试'
    } else if (err.response?.status === 401) {
      error.value = '登录已过期，请重新登录'
    } else {
      error.value = err.response?.data?.message || '生成失败，请重试'
    }
  } finally {
    loading.value = false
    console.log('生成请求结束')
  }
}
</script>

<style scoped>
/* 这里可以添加样式 */
</style> 