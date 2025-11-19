<template>
  <div class="w-[280px] h-[220px] flex flex-col" v-if="!showResult">
    <!-- 头部 -->
    <div class="text-base font-bold text-gray-800 mb-2">
      AI角色生成器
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

  <!-- 结果显示 -->
  <div class="w-[480px] h-[400px] flex flex-col overflow-auto space-y-3 p-3" v-else>
    <!-- 角色名称 -->
    <div class="text-lg font-bold text-gray-800">
      {{ response.data.name }}
    </div>

    <!-- 角色属性列表 -->
    <div class="space-y-3">
      <div 
        v-for="(attr, index) in characterAttributes" 
        :key="index"
        class="bg-gray-50 rounded-lg p-4"
      >
        <div class="text-sm font-medium text-gray-700 mb-1">{{ attr.key }}:</div>
        <p class="text-sm text-gray-600 leading-relaxed">{{ attr.value }}</p>
      </div>
    </div>

    <div class="flex items-center justify-between mt-4">
      <div class="text-sm text-gray-600">AI生成的角色仅供参考，请根据需要调整!</div>
      <button 
        class="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
        @click="closeBubble"
      >
        使用
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { aiAPI } from '@/api/ai'

const emit = defineEmits(['close']);

// 状态控制
const showStyle = ref(false)
const showExtra = ref(false)
const loading = ref(false)
const error = ref('')
const showResult = ref(false)
const response = ref(null)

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

// 处理关闭
const closeBubble = () => {
  emit('close')
}

// 提取角色属性
const characterAttributes = computed(() => {
  if (!response.value || !response.value.data || !response.value.data.description) {
    return []
  }
  
  // 如果描述是字符串，则尝试解析成数组
  if (typeof response.value.data.description === 'string') {
    try {
      return JSON.parse(response.value.data.description)
    } catch (err) {
      return []
    }
  }
  
  return response.value.data.description
})

// 处理生成请求
const handleGenerate = async () => {
  try {
    loading.value = true
    error.value = ''
    
    // 构建请求数据
    const data = {
      ...(style.value && { style: style.value }),
      ...(extraRequirements.value && { extraRequirements: extraRequirements.value })
    }
    
    // 调用API
    response.value = await aiAPI.generateRoleInfo(data)
    showResult.value = true
    
  } catch (err) {
    error.value = '生成失败，请重试'
    console.error('生成失败:', err)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
/* 可以添加组件特定样式 */
</style> 