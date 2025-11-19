<template>
  <div class="flex flex-col h-full bg-white dark:bg-gray-900">
    <!-- 固定头部 -->
    <header class="sticky top-0 z-20 bg-white dark:bg-gray-900 px-4 sm:px-6 py-3 border-b border-gray-200 dark:border-gray-700">
      <div class="flex items-center justify-between w-full mx-auto">
        <!-- 左侧按钮 -->
        <div class="flex items-center space-x-2">
          <button @click="goBack" title="返回上一页" class="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-200/70 dark:hover:bg-gray-700/70 hover:text-gray-700 dark:hover:text-gray-200 transition-colors">
            <Icon icon="ant-design:arrow-left-outlined" class="text-xl" />
          </button>
          <button v-if="indexStore.isMobile" @click="toggleSidebar" title="切换侧边导航" class="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-200/70 dark:hover:bg-gray-700/70 hover:text-gray-700 dark:hover:text-gray-200 transition-colors">
            <Icon icon="tabler:menu-2" class="text-xl" />
          </button>
        </div>
        
        <!-- 中间标题 -->
        <div class="text-center">
          <h1 class="text-xl font-semibold text-gray-800 dark:text-gray-100">
            AI小说创作 · 新版
          </h1>
          <p class="text-sm text-gray-500 dark:text-gray-400">
            选择标签，开启创作之旅
          </p>
        </div>
        
        <!-- 右侧按钮 -->
        <div>
          <button @click="goToTraditionalCreate" title="传统方式创建新作品" class="px-3 py-2 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-200/70 dark:hover:bg-gray-700/70 hover:text-gray-800 dark:hover:text-gray-200 transition-colors">
            传统新建
          </button>
        </div>
      </div>
    </header>

    <!-- 主要内容区域 -->
    <main class="flex-grow overflow-auto">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        
        <!-- 顶部操作栏 -->
        <div class="flex items-center justify-between mb-8">
          <!-- 左侧：搜索框 -->
          <div class="flex-1 max-w-md">
            <SearchBox 
              :allTags="allTags"
              :selectedTags="selectedTags"
              @search="handleSearch"
              @create-tag="handleCreateTag"
              @select-tag="handleSelectTag"
            />
          </div>
          
          <!-- 右侧：开始创作按钮 -->
          <div v-if="selectedTags.length > 0">
            <button 
              @click="startCreation"
              class="px-6 py-2.5 bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 
                     text-white font-semibold rounded-lg shadow-md hover:shadow-lg 
                     transform hover:scale-105 transition-all duration-200 ease-in-out"
            >
              <Icon icon="tabler:sparkles" class="inline mr-2" />
              开始AI创作
            </button>
          </div>
        </div>

        <!-- 已选择的标签展示 -->
        <div v-if="selectedTags.length > 0" class="mb-8">
          <h3 class="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-4">
            已选择的创作元素：
          </h3>
          <div class="flex flex-wrap gap-2">
            <div 
              v-for="tag in selectedTags" 
              :key="tag.id"
              class="inline-flex items-center px-3 py-1.5 sm:px-2 sm:py-1 text-white rounded-full text-sm sm:text-xs font-medium selected-tag"
              style="background-color: #4D5562;"
            >
              <span>{{ tag.name }}</span>
              <button 
                @click="removeTag(tag)"
                class="ml-2 hover:bg-white/20 rounded-full p-0.5 transition-colors"
              >
                <Icon icon="tabler:x" class="w-3 h-3 sm:w-2.5 sm:h-2.5" />
              </button>
            </div>
          </div>
        </div>

        <!-- 标签海组件 -->
        <TagSelector 
          :selectedTags="selectedTags"
          :maxSelection="10"
          :searchQuery="currentSearchQuery"
          @update:selectedTags="selectedTags = $event"
          @tags-loaded="allTags = $event"
        />

      </div>
    </main>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import { useIndexStore } from '@/stores/index'
import TagSelector from './components/TagSelector.vue'
import SearchBox from './components/SearchBox.vue'

const router = useRouter()
const indexStore = useIndexStore()

// 选中的标签
const selectedTags = ref([])
// 当前搜索关键词
const currentSearchQuery = ref('')

// 所有可用标签（从TagSelector组件获取）
const allTags = ref([])

// 移除标签
const removeTag = (tagToRemove) => {
  selectedTags.value = selectedTags.value.filter(tag => tag.id !== tagToRemove.id)
}

// 处理搜索
const handleSearch = (query) => {
  currentSearchQuery.value = query
}

// 处理创建自定义标签
const handleCreateTag = (tagName) => {
  const customTag = {
    id: `custom_${Date.now()}`,
    name: tagName,
    isCustom: true
  }
  
  if (selectedTags.value.length < 10) {
    selectedTags.value.push(customTag)
  }
}

// 处理选择已存在的标签
const handleSelectTag = (tag) => {
  if (selectedTags.value.length < 10 && !selectedTags.value.some(t => t.id === tag.id)) {
    selectedTags.value.push(tag)
  }
}

// 开始创作
const startCreation = () => {
  if (selectedTags.value.length === 0) return
  
  // TODO: 跳转到聊天界面，传递选中的标签
  console.log('开始创作，选中标签：', selectedTags.value)
}

// 导航方法
const goBack = () => router.go(-1)
const toggleSidebar = () => indexStore.toggleSidebar()
const goToTraditionalCreate = () => router.push('/novel/save')
</script>

<style scoped>
/* 响应式调整已选择标签 */
@media (max-width: 640px) {
  .selected-tag {
    min-height: 28px;
  }
}
</style>