<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-900 py-4 px-3 sm:px-5 lg:px-6">
    <div class="max-w-4xl mx-auto bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden">
      <!-- 加载状态 -->
      <div v-if="loading" class="flex flex-col items-center justify-center py-12">
        <div class="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-gray-900 dark:border-gray-100 mb-4"></div>
        <p class="text-gray-600 dark:text-gray-400">正在加载内容...</p>
      </div>
      
      <!-- 错误状态 -->
      <div v-else-if="error" class="flex flex-col items-center justify-center py-12">
        <div class="text-red-500 dark:text-red-400 text-4xl mb-4">
          <Icon icon="tabler:alert-triangle" />
        </div>
        <h2 class="text-lg font-medium text-gray-800 dark:text-gray-200 mb-2">无法加载预览</h2>
        <p class="text-gray-600 dark:text-gray-400 mb-6 text-center px-4">{{ errorMessage }}</p>
        <div class="flex space-x-3">
          <button 
            @click="tryAgain" 
            class="px-4 py-2 bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-800 rounded-lg hover:bg-gray-700 dark:hover:bg-gray-300"
          >
            重试
          </button>
          <button 
            @click="goToHome" 
            class="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600"
          >
            返回首页
          </button>
        </div>
      </div>
      
      <!-- 小说内容 -->
      <div v-else class="p-5 md:p-6">
        <!-- 小说标题 -->
        <h1 class="text-xl md:text-2xl font-bold text-gray-900 dark:text-white mb-4 pb-3 border-b border-gray-200 dark:border-gray-700">{{ novelInfo.title }}</h1>
        
        <!-- 章节内容 -->
        <div v-if="novelInfo.chapters && novelInfo.chapters.length > 0">
          <div v-for="chapter in novelInfo.chapters" :key="chapter.chapterId">
            <h2 class="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3 border-b border-gray-200 dark:border-gray-700 pb-1">
              {{ chapter.title }}
            </h2>
            <div class="prose dark:prose-invert prose-sm sm:prose-base max-w-none">
              <p v-for="(paragraph, index) in formatContent(chapter.content)" :key="index" class="mb-3 text-gray-700 dark:text-gray-300">
                {{ paragraph }}
              </p>
            </div>
          </div>
        </div>
        <div v-else class="flex flex-col items-center justify-center py-8">
          <p class="text-gray-500 dark:text-gray-400">该小说暂无章节内容</p>
        </div>
        
        <!-- 分页导航 -->
        <div v-if="novelInfo.totalPages > 1" class="mt-6 flex justify-center border-t border-gray-200 dark:border-gray-700 pt-4">
          <div class="flex items-center space-x-1 md:space-x-2">
            <button 
              @click="changePage(1)" 
              :disabled="currentPage === 1"
              class="px-2 py-1 rounded-md border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 disabled:opacity-50 text-sm"
              :class="{'hover:bg-gray-100 dark:hover:bg-gray-700': currentPage !== 1}"
            >
              首章
            </button>
            <button 
              @click="changePage(currentPage - 1)" 
              :disabled="currentPage === 1"
              class="px-2 py-1 rounded-md border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 disabled:opacity-50 text-sm"
              :class="{'hover:bg-gray-100 dark:hover:bg-gray-700': currentPage !== 1}"
            >
              上一章
            </button>
            <span class="px-2 py-1 text-gray-700 dark:text-gray-300 text-sm">
              {{ currentPage }} / {{ novelInfo.totalPages }}
            </span>
            <button 
              @click="changePage(currentPage + 1)" 
              :disabled="currentPage === novelInfo.totalPages"
              class="px-2 py-1 rounded-md border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 disabled:opacity-50 text-sm"
              :class="{'hover:bg-gray-100 dark:hover:bg-gray-700': currentPage !== novelInfo.totalPages}"
            >
              下一章
            </button>
            <button 
              @click="changePage(novelInfo.totalPages)" 
              :disabled="currentPage === novelInfo.totalPages"
              class="px-2 py-1 rounded-md border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 disabled:opacity-50 text-sm"
              :class="{'hover:bg-gray-100 dark:hover:bg-gray-700': currentPage !== novelInfo.totalPages}"
            >
              末章
            </button>
          </div>
        </div>
      </div>
      
      <!-- 页脚信息 -->
      <div class="bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 px-6 py-3">
        <div class="flex justify-between items-center">
          <p class="text-xs text-gray-500 dark:text-gray-400">
            本内容为预览版，仅供阅读。版权归作者所有。
          </p>
          <button 
            @click="goToHome" 
            class="text-xs text-blue-600 dark:text-blue-400 hover:underline"
          >
            返回首页
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Icon } from "@iconify/vue"
import { novelPreviewAPI } from '@/api/novel-preview'

const route = useRoute()
const router = useRouter()

// 状态
const loading = ref(true)
const error = ref(false)
const errorMessage = ref('')
const novelInfo = ref({
  title: '',
  description: '',
  totalChapters: 0,
  pageNum: 1,
  pageSize: 3,
  totalPages: 0,
  chapters: []
})

// 当前页码
const currentPage = ref(1)
const pageSize = ref(1) // 每页只显示1章

// 从URL获取访问哈希
const accessHash = computed(() => {
  return route.params.accessHash
})

// 从URL获取页码
const pageFromRoute = computed(() => {
  return route.params.page ? parseInt(route.params.page) : 1
})

// 获取小说预览内容
const fetchNovelPreview = async () => {
  if (!accessHash.value) {
    setError('无效的预览链接')
    return
  }
  
  try {
    loading.value = true
    error.value = false
    
    const response = await novelPreviewAPI.preview(accessHash.value, {
      pageNum: currentPage.value,
      pageSize: pageSize.value
    })
    
    if (!response || response.code !== 200 || !response.data) {
      setError('获取预览内容失败')
      return
    }
    
    novelInfo.value = response.data
    
    // 更新当前页码
    currentPage.value = novelInfo.value.pageNum || 1
  } catch (err) {
    console.error('获取预览失败:', err)
    let message = '获取预览内容失败，请稍后重试'
    
    if (err.response) {
      if (err.response.status === 404) {
        message = '预览链接不存在或已失效'
      } else if (err.response.status === 403) {
        message = '预览链接已被禁用'
      }
    }
    
    setError(message)
  } finally {
    loading.value = false
  }
}

// 设置错误
const setError = (message) => {
  loading.value = false
  error.value = true
  errorMessage.value = message
}

// 重试加载
const tryAgain = () => {
  fetchNovelPreview()
}

// 切换页面
const changePage = (page) => {
  if (page < 1 || page > novelInfo.value.totalPages) {
    return
  }
  
  // 更新URL（使用路径参数而非查询参数）
  router.push({
    path: `/preview/${accessHash.value}/${page}`
  })
}

// 格式化章节内容
const formatContent = (content) => {
  if (!content) return []
  
  // 将内容按段落分割
  return content.split('\n').filter(p => p.trim() !== '')
}

// 初始化
onMounted(() => {
  // 从路由获取页码
  currentPage.value = pageFromRoute.value
  
  // 加载预览内容
  fetchNovelPreview()
})

// 监听路由参数变化
watch(pageFromRoute, (newPage) => {
  if (currentPage.value !== newPage) {
    currentPage.value = newPage
    fetchNovelPreview()
    // 滚动到顶部
    window.scrollTo(0, 0)
  }
})

// 返回首页
const goToHome = () => {
  router.push('/')
}
</script>

<style scoped>
.prose {
  max-width: 65ch;
  margin: 0 auto;
}

.prose p {
  line-height: 1.75;
}
</style> 