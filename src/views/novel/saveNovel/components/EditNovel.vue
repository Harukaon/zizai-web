<!-- 小说修改组件 -->
<template>
  <div class="bg-white dark:bg-gray-900 rounded-xl">
    <!-- 加载状态 -->
    <div v-if="loading" class="flex items-center justify-center py-12 md:py-20">
      <div class="animate-spin rounded-full h-10 w-10 md:h-12 md:w-12 border-b-2 border-gray-900 dark:border-gray-300"></div>
    </div>

    <div v-else>
      <!-- 顶部标题栏 -->
      <div class="border-b border-gray-100 dark:border-gray-900 px-4 md:px-8 py-3 md:py-5 flex justify-between items-center sticky top-0 z-10 bg-white dark:bg-gray-900 rounded-t-xl">
        <div class="flex items-center space-x-4">
          <h2 class="text-xl md:text-2xl font-medium text-gray-800 dark:text-gray-200"></h2>
        </div>
        <button
          class="px-4 py-1.5 md:px-6 md:py-2.5 text-white bg-gray-900 hover:bg-gray-800 dark:bg-gray-800 dark:hover:bg-gray-700 transition-colors duration-200 flex items-center gap-1 md:gap-2 rounded-full text-sm md:text-base"
          @click="saveNovel"
          :disabled="saving"
        >
          <svg v-if="saving" class="animate-spin h-4 w-4 md:h-5 md:w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <svg v-else class="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
          </svg>
          <span>{{ saving ? '保存中...' : '保存修改' }}</span>
        </button>
      </div>

      <!-- 内容区域 -->
      <div class="px-4 md:px-8 py-4 md:py-6 space-y-8 md:space-y-12">
        <!-- 基本信息部分 -->
        <div>
          <h3 class="text-base md:text-lg font-medium text-gray-800 dark:text-gray-200 mb-4 md:mb-6 flex items-center border-l-4 border-gray-900 dark:border-gray-600 pl-3 rounded-l">
            基本信息
          </h3>
          
          <div class="space-y-4 md:space-y-6 pl-2 md:pl-4">
            <!-- 标题输入 -->
            <div>
              <label class="block mb-1 md:mb-2 text-sm md:text-base text-gray-700 dark:text-gray-300">小说标题 <span class="text-red-500 dark:text-red-400">*</span></label>
              <input
                v-model="form.title"
                type="text"
                class="w-full px-3 md:px-4 py-2 md:py-3 text-sm md:text-base bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 outline-none transition-all duration-200 focus:border-gray-900 dark:focus:border-gray-600 rounded-lg dark:text-gray-200"
                :class="{ 'border-red-300 dark:border-red-400': errors.title }"
                placeholder="请输入小说标题"
                @input="validateField('title')"
              />
              <p v-if="errors.title" class="mt-1 md:mt-2 text-xs md:text-sm text-red-500 dark:text-red-400">{{ errors.title }}</p>
            </div>

            <!-- 类型选择 -->
            <div>
              <label class="block mb-1 md:mb-2 text-sm md:text-base text-gray-700 dark:text-gray-300">小说类型 <span class="text-red-500 dark:text-red-400">*</span></label>
              <div class="flex flex-wrap gap-2 md:gap-4">
                <!-- 加载中状态 -->
                <div v-if="loadingTypes" class="flex items-center text-gray-400 dark:text-gray-500">
                  <span class="mr-2 text-sm md:text-base">加载类型...</span>
                  <div class="w-4 h-4 border-2 border-gray-300 dark:border-gray-600 border-t-gray-600 dark:border-t-gray-300 rounded-full animate-spin"></div>
                </div>

                <!-- 已加载状态 -->
                <template v-else>
                  <button
                    v-for="type in displayedTypes"
                    :key="type.type"
                    class="px-3 py-1.5 md:px-6 md:py-2.5 transition-colors duration-200 rounded-full text-xs md:text-sm"
                    :class="form.type === type.type 
                      ? 'bg-gray-900 dark:bg-gray-700 text-white' 
                      : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'"
                    @click="selectType(type.type)"
                  >
                    {{ type.name }}
                  </button>

                  <!-- 更多按钮 -->
                  <button 
                    v-if="needMoreButton" 
                    class="px-3 py-1.5 md:px-6 md:py-2.5 rounded-full text-xs md:text-sm bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700"
                    @click="toggleShowAllTypes"
                  >
                    {{ showAllTypes ? '收起' : '更多...' }}
                  </button>
                </template>
              </div>
              <p v-if="errors.type" class="mt-1 md:mt-2 text-xs md:text-sm text-red-500 dark:text-red-400">{{ errors.type }}</p>
            </div>

            <!-- 描述输入 -->
            <div>
              <label class="block mb-1 md:mb-2 text-sm md:text-base text-gray-700 dark:text-gray-300">小说简介 <span class="text-red-500 dark:text-red-400">*</span></label>
              <textarea
                v-model="form.description"
                rows="3"
                class="w-full px-3 md:px-4 py-2 md:py-3 text-sm md:text-base bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 outline-none transition-all duration-200 focus:border-gray-900 dark:focus:border-gray-600 resize-none rounded-lg dark:text-gray-200"
                :class="{ 'border-red-300 dark:border-red-400': errors.description }"
                placeholder="请输入小说简介"
                @input="validateField('description')"
              ></textarea>
              <div class="flex justify-between mt-1 md:mt-2">
                <p v-if="errors.description" class="text-xs md:text-sm text-red-500 dark:text-red-400">{{ errors.description }}</p>
                <p class="text-xs text-gray-400 dark:text-gray-500">
                  {{ form.description.length }}/500 字
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- 大纲内容部分 -->
        <div>
          <h3 class="text-base md:text-lg font-medium text-gray-800 dark:text-gray-200 mb-4 md:mb-6 flex items-center border-l-4 border-gray-900 dark:border-gray-600 pl-3 rounded-l">
            大纲内容
          </h3>
          
          <div class="pl-2 md:pl-4">
            <textarea
              v-model="form.outline"
              rows="8"
              readonly
              class="w-full px-3 md:px-4 py-2 md:py-3 text-sm md:text-base bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 resize-vertical rounded-lg dark:text-gray-200 cursor-not-allowed"
              placeholder="暂无大纲内容"
            ></textarea>
            <div class="flex justify-end mt-1 md:mt-2">
              <p class="text-xs text-gray-400 dark:text-gray-500">
                {{ form.outline.length }} 字
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { novelAPI } from '@/api/novel'
import { useNovelStore } from '@/stores/novelStore'

const route = useRoute()
const router = useRouter()
const novelId = route.params.novelId
const novelStore = useNovelStore()

// 状态变量
const loading = ref(true)
const saving = ref(false)

// 表单数据
const form = ref({
  novelId,
  title: '',
  type: '',
  description: '',
  outline: ''
})

// 错误信息
const errors = ref({})

// 小说类型相关状态
const novelTypes = ref([])
const loadingTypes = ref(false)
const showAllTypes = ref(false)
const visibleTypesCount = 4 // 默认显示的类型数量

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

// 计算当前显示的类型列表
const displayedTypes = computed(() => {
  if (showAllTypes.value) {
    return novelTypes.value
  }
  return novelTypes.value.slice(0, visibleTypesCount)
})

// 是否需要显示"更多"按钮
const needMoreButton = computed(() => novelTypes.value.length > visibleTypesCount)

// 展开/收起全部类型
const toggleShowAllTypes = () => {
  showAllTypes.value = !showAllTypes.value
}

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
  const value = form.value[field]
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

// 选择小说类型
const selectType = (value) => {
  form.value.type = value
  validateField('type')
}

// 加载小说数据
const loadNovelData = async () => {
  try {
    loading.value = true
    
    // 获取小说详情（包含基本信息和大纲）
    const response = await novelAPI.getDetail(novelId)
    const data = response.data
    
    // 1. 填充基本信息
    form.value.title = data.novel.title
    form.value.type = data.novel.type
    form.value.description = data.novel.description
    
    // 2. 填充大纲
    form.value.outline = data.outline?.content || ''
    
  } catch (error) {
    console.error('加载小说数据失败:', error)
    message.error('加载小说数据失败')
  } finally {
    loading.value = false
  }
}

// 保存小说
const saveNovel = async () => {
  if (!validateForm()) {
    message.warning('请完善必填信息')
    return
  }
  
  try {
    saving.value = true
    
    // 1. 更新小说基本信息
    await novelAPI.update({
      novelId,
      title: form.value.title,
      type: form.value.type,
      description: form.value.description
    })
    
    // 2. 更新全局小说状态
    await novelStore.refreshNovelCount()
    
    message.success('保存成功')
    router.push('/novel')
  } catch (error) {
    console.error('保存失败:', error)
    message.error('保存失败')
  } finally {
    saving.value = false
  }
}

// 组件挂载时加载数据
onMounted(() => {
  loadNovelData()
  fetchNovelTypes() // 获取小说类型列表
})
</script> 