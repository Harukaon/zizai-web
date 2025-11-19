<template>
  <div class="p-4 md:p-6">
    <!-- 所有步骤的容器，固定高度 -->
    <div class="h-[500px] md:h-[600px] flex flex-col">
      <!-- 基本信息 -->
      <div v-show="props.currentStep === 0" class="h-full flex flex-col">
        <div class="flex-1 flex flex-col">
          <!-- 标题输入 -->
          <div class="mb-4 md:mb-8">
            <input
              v-model="basicForm.title"
              type="text"
              class="w-full text-xl md:text-3xl border-b border-transparent font-light bg-transparent outline-none 
                     placeholder-gray-300 dark:placeholder-gray-600 text-gray-800 dark:text-gray-100
                     transition-all duration-300 focus:border-gray-300 dark:focus:border-gray-600"
              placeholder="为你的作品命名..."
              @input="validateField('title')"
            />
            <p v-if="errors.title" class="mt-2 text-sm text-red-500 dark:text-red-400">{{ errors.title }}</p>
          </div>

          <!-- 类型选择 -->
          <div class="mb-4 md:mb-8">
            <!-- 搜索图标和搜索输入框 -->
            <div class="mb-2 relative">
              <div class="flex items-center">
                <button 
                  @click="toggleSearchBox" 
                  class="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200 focus:outline-none"
                >
                  <svg class="w-4 h-4 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </button>
                <div 
                  class="overflow-hidden transition-all duration-300 ease-in-out"
                  :class="searchVisible ? 'w-40 md:w-56 opacity-100 ml-2' : 'w-0 opacity-0'"
                >
                  <input
                    ref="searchInputRef"
                    v-model="typeSearchQuery"
                    type="text"
                    class="w-full text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-2.5 py-1.5 
                           focus:outline-none focus:border-gray-400 dark:focus:border-gray-500
                           bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200"
                    placeholder="搜索类型或描述..."
                    @blur="closeSearchBox"
                  />
                </div>
              </div>
            </div>
            
            <!-- 水平滚动的类型列表 -->
            <div class="max-w-full md:max-w-[800px]">
              <el-scrollbar>
                <div class="flex gap-2 md:gap-3 py-2">
                  <!-- 加载中状态 -->
                  <div v-if="loadingTypes" class="flex items-center text-gray-400 dark:text-gray-500 px-4">
                    <span class="mr-2">加载类型...</span>
                    <div class="w-4 h-4 border-2 border-gray-300 dark:border-gray-600 border-t-gray-600 dark:border-t-gray-300 rounded-full animate-spin"></div>
                  </div>

                  <!-- 已加载状态 -->
                  <template v-else>
                    <button
                      v-for="type in filteredTypes"
                      :key="type.type"
                      class="px-4 py-2 md:px-6 md:py-3 rounded-full text-xs md:text-sm transition-colors duration-200 whitespace-nowrap"
                      :class="basicForm.type === type.type 
                        ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900' 
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'"
                      @click="selectType(type.type)"
                    >
                      {{ type.name }}
                    </button>
                  </template>
                </div>
              </el-scrollbar>
            </div>
            <p v-if="errors.type" class="mt-2 text-sm text-red-500 dark:text-red-400">{{ errors.type }}</p>
          </div>

          <!-- 描述输入 - 让它占据剩余空间 -->
          <div class="flex-1 flex flex-col">
            <textarea
              v-model="basicForm.description"
              class="w-full flex-1 text-base md:text-lg bg-transparent outline-none resize-none 
                     placeholder-gray-300 dark:placeholder-gray-600 text-gray-700 dark:text-gray-200"
              placeholder="简单描述一下你的作品..."
              @input="validateField('description')"
            />
            <p v-if="errors.description" class="mt-2 text-sm text-red-500 dark:text-red-400">{{ errors.description }}</p>
          </div>
        </div>

        <!-- 底部按钮 -->
        <div class="flex flex-col md:flex-row justify-between items-center pt-4 md:pt-8 gap-4 md:gap-0">
          <div class="text-gray-500 dark:text-gray-400 text-sm md:text-base">
            <!-- 想跳过这些繁琐步骤？ -->
             想快速体验字在AI?
             <span class="cursor-pointer text-blue-500 dark:text-blue-400"  @click="handleQuickCreate">立即开始</span>
          </div>
          <div class="flex gap-2 md:gap-4 w-full md:w-auto justify-end">
            <button
              v-if="props.currentStep > 0"
              class="px-4 py-2 md:px-8 md:py-3 text-sm md:text-base text-gray-600 dark:text-gray-300 rounded-full 
                     hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
              @click="updateStep(props.currentStep - 1)"
            >
              上一步
            </button>
            <button
              class="px-4 py-2 md:px-8 md:py-3 text-sm md:text-base text-white bg-gray-900 dark:bg-gray-100 dark:text-gray-900 
                     rounded-full hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors duration-200"
              @click="handleNextOrSubmit"
            >
              {{ props.currentStep === 1 ? '完成创建' : '继续' }}
            </button>
          </div>
        </div>
      </div>

      <!-- 大纲内容 -->
      <div v-show="props.currentStep === 1" class="h-full flex flex-col">
        <div class="flex-1">
          <textarea
            v-model="outlineContent"
            class="w-full h-full text-base md:text-lg bg-transparent border-none outline-none resize-none 
                   placeholder-gray-300 dark:placeholder-gray-600 text-gray-700 dark:text-gray-200"
            placeholder="开始规划你的故事大纲，或者等你有了精彩的想法在编写"
          />
        </div>

        <!-- 底部按钮 -->
        <div class="flex justify-end gap-2 md:gap-4 pt-4 md:pt-8">
          <button
            v-if="props.currentStep > 0"
            class="px-4 py-2 md:px-8 md:py-3 text-sm md:text-base text-gray-600 dark:text-gray-300 rounded-full 
                   hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
            @click="updateStep(props.currentStep - 1)"
          >
            上一步
          </button>
          <button
            class="px-4 py-2 md:px-8 md:py-3 text-sm md:text-base text-white bg-gray-900 dark:bg-gray-100 dark:text-gray-900
                   rounded-full hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors duration-200"
            @click="handleNextOrSubmit"
          >
            {{ props.currentStep === 1 ? '完成创建' : '继续' }}
          </button>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElScrollbar } from 'element-plus'
import { novelAPI } from '@/api/novel'
import { outlineAPI } from '@/api/outline'
import { useNovelStore } from '@/stores/novelStore'

const props = defineProps({
  currentStep: {
    type: Number,
    required: true
  }
})

const emit = defineEmits(['update:current-step'])

const router = useRouter()
const novelStore = useNovelStore()

const basicForm = ref({
  title: '',
  type: '',
  description: ''
})
const outlineContent = ref('')
const errors = ref({})

// 小说类型相关状态
const novelTypes = ref([])
const loadingTypes = ref(false)
const showAllTypes = ref(false)
const visibleTypesCount = 4 // 默认显示的类型数量
const typeSearchQuery = ref('')
const searchVisible = ref(false)
const searchInputRef = ref(null)

// 获取小说类型
const fetchNovelTypes = async () => {
  try {
    loadingTypes.value = true
    const res = await novelAPI.getTypes()
    if (res.code === 200 && res.data) {
      // 按照sortOrder排序
      novelTypes.value = res.data.sort((a, b) => a.sortOrder - b.sortOrder)
    }
  } catch (error) {
    console.error('获取小说类型失败:', error)
  } finally {
    loadingTypes.value = false
  }
}

// 筛选后的类型列表
const filteredTypes = computed(() => {
  // 如果没有搜索关键词，显示所有类型（不再需要展开/收起逻辑）
  if (!typeSearchQuery.value) {
    return novelTypes.value
  }
  
  // 否则按照关键词筛选
  const query = typeSearchQuery.value.toLowerCase()
  return novelTypes.value.filter(type => 
    type.name.toLowerCase().includes(query) || 
    (type.description && type.description.toLowerCase().includes(query))
  )
})

// 组件加载时获取小说类型
onMounted(() => {
  fetchNovelTypes()
})

// 字段验证规则
const rules = {
  title: [
    { required: true, message: '请输入小说标题' },
    { min: 2, max: 50, message: '标题长度在2-50个字符之间' }
  ],
  type: [
    { required: true, message: '请选择小说类型' }
  ],
  description: [
    { required: true, message: '请输入小说简介' },
    { min: 0, max: 500, message: '简介长度在10-500个字符之间' }
  ]
}

// 验证单个字段
const validateField = (field) => {
  const value = basicForm.value[field]
  const fieldRules = rules[field]
  
  errors.value[field] = ''
  
  for (const rule of fieldRules) {
    if (rule.required) {
      if (field === 'type') {
        // 对类型字段进行特殊处理
        if (!value && value !== 0) { // 检查是否为空或未定义
          errors.value[field] = rule.message
          break
        }
      } else {
        // 其他字段的常规检查
        if (!value) {
          errors.value[field] = rule.message
          break
        }
      }
    }
    if (rule.min && value.length < rule.min) {
      errors.value[field] = rule.message
      break
    }
    if (rule.max && value.length > rule.max) {
      errors.value[field] = rule.message
      break
    }
  }
}

// 验证所有字段
const validateForm = () => {
  Object.keys(rules).forEach(validateField)
  return !Object.values(errors.value).some(error => error)
}

const selectType = (value) => {
  basicForm.value.type = value
  validateField('type') // 选择类型后立即验证
}

const updateStep = (step) => {
  emit('update:current-step', step)
}

const handleNextOrSubmit = () => {
  if (props.currentStep === 1) {
    handleSubmit()
  } else {
    handleNext()
  }
}

const handleNext = async () => {
  if (props.currentStep === 0) {
    if (validateForm()) {
      updateStep(props.currentStep + 1)
    }
  } else {
    updateStep(props.currentStep + 1)
  }
}

const handleSubmit = async () => {
  try {
    // 1. 创建小说
    const { data } = await novelAPI.create(basicForm.value)
    const novelId = data.novelId

    // 2. 保存大纲
    if (outlineContent.value) {
      await outlineAPI.save({
        novelId,
        content: outlineContent.value
      })
    }

    // 创建完成后跳转到小说列表页
    // 列表页会自动刷新数据
    router.push('/novel')
  } catch (error) {
    console.error('创建失败:', error)
  }
}

// 快速创建小说
const handleQuickCreate = async () => {
  try {
    // 首先获取类型列表（如果还没有）
    if (novelTypes.value.length === 0) {
      await fetchNovelTypes()
    }
    
    // 使用第一个可用的类型，如果没有类型则使用0
    const defaultType = novelTypes.value.length > 0 ? novelTypes.value[0].type : 0
    
    const quickNovel = {
      title: '未命名小说',
      type: defaultType,
      description: ' '
    }
    
    const { data } = await novelAPI.create(quickNovel)
    
    // 创建完成后跳转到小说列表页
    router.push('/novel')
  } catch (error) {
    console.error('快速创建失败:', error)
  }
}

// 搜索框切换
const toggleSearchBox = () => {
  searchVisible.value = !searchVisible.value
  
  // 如果是打开搜索框，等待动画完成后聚焦输入框
  if (searchVisible.value) {
    setTimeout(() => {
      searchInputRef.value?.focus()
    }, 300)
  }
}

// 关闭搜索框
const closeSearchBox = () => {
  // 如果搜索框中有内容，不关闭
  if (typeSearchQuery.value) {
    return
  }
  
  searchVisible.value = false
}
</script> 