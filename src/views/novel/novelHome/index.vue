<template>
  <div class="h-full bg-white dark:bg-gray-900">
    <!-- 顶部区域 -->
    <div class="border-b border-gray-200 dark:border-gray-800">
      <div class="max-w-7xl mx-auto pt-6 md:pt-12 px-4 md:px-6 pb-6 md:pb-8">
        <!-- 标题区 -->
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 md:gap-8">
          <div class="flex items-center">
            <!-- 导航栏按钮 -->
            <button
              @click="indexStore.toggleSidebar()"
              class="md:hidden mr-5 md:mr-6 px-5 py-2.5 md:px-6 md:py-3 rounded-lg text-gray-800 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-800 text-lg md:text-xl font-semibold"
            >
              菜单
            </button>

            <div>
              <h1 class="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100">创作中心</h1>
              <p class="mt-1 md:mt-2 text-sm md:text-base text-gray-600 dark:text-gray-400">
                {{ formattedDate }} · {{ getDaysSinceFirstNovel() }}天创作历程
              </p>
            </div>
          </div>

          <!-- 创建按钮 -->
          <div class="flex items-center self-end md:self-auto gap-2 md:gap-3 ml-auto md:ml-0">
            <!-- 智能创建按钮 -->
            <button @click="$router.push('/ai-inspiration')"
                   class="px-4 py-2 md:px-6 md:py-3 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 
                        rounded-lg hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors text-sm md:text-base">
              <span class="font-medium">
                智能创建
              </span>
            </button>
          </div>
        </div>

        <!-- 数据统计和功能入口 -->
        <div class="mt-6 md:mt-8 flex flex-col md:flex-row gap-4">
          <!-- 作品总数 - 移动端全宽，桌面端固定宽度 -->
          <div class="w-full md:w-32 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 md:p-5 bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 shadow-sm hover:shadow-md transition-all duration-300 hover:translate-y-[-2px] flex flex-row md:flex-col justify-center items-center text-center h-24 md:h-36 group">
            <Icon icon="tabler:book" class="text-gray-600 dark:text-gray-400 group-hover:text-gray-700 w-5 h-5 mb-0 md:mb-2 mr-3 md:mr-0 transition-colors" />
            <div class="flex flex-col md:block">
              <div class="text-lg font-bold text-gray-900 dark:text-white mb-1">
                {{ total }}
                <span class="text-xs text-gray-500 dark:text-gray-400 font-normal">部</span>
              </div>
              <div class="text-xs text-gray-500 dark:text-gray-400 line-clamp-1">
                {{ getCreationYearRange() }}
              </div>
            </div>
          </div>

          <!-- 右侧三个功能卡片 - 移动端2列，桌面端3列 -->
          <div class="flex-1 grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
            <!-- 最新提示词卡片 -->
            <div @click="$router.push('/prompt-tool')" class="border border-gray-200 dark:border-gray-800 rounded-2xl p-3 md:p-5 bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 shadow-sm hover:shadow-md transition-all duration-300 hover:translate-y-[-2px] cursor-pointer h-28 md:h-36 flex flex-col group">
              <div class="flex items-center mb-2 md:mb-3">
                <Icon icon="tabler:terminal-2" class="mr-2 text-purple-500 group-hover:text-purple-600 w-4 h-4 transition-colors" />
                <h3 class="text-xs md:text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">提示词大厅</h3>
              </div>

              <div class="flex-1 overflow-hidden">
                <div v-if="loadingPrompts" class="text-xs text-gray-500 flex items-center">
                  <div class="w-1.5 h-1.5 bg-purple-400 rounded-full mr-2 animate-pulse flex-shrink-0"></div>
                  <span class="truncate">加载中...</span>
                </div>
                <div v-else-if="recentPrompts.length === 0" class="text-xs text-gray-500 flex items-center">
                  <div class="w-1.5 h-1.5 bg-gray-300 rounded-full mr-2 flex-shrink-0"></div>
                  <span class="truncate">暂无内容</span>
                </div>
                <div v-else class="space-y-1 md:space-y-1.5">
                  <div v-for="(prompt, index) in recentPrompts.slice(0, indexStore.isMobile ? 1 : 2)" :key="prompt.id" 
                       class="text-xs text-gray-600 dark:text-gray-400 flex items-start">
                    <div class="w-1 h-1 bg-purple-400 rounded-full mr-2 mt-1.5 flex-shrink-0"></div>
                    <span class="truncate leading-relaxed">{{ prompt.title || '无标题' }}</span>
                  </div>
                  <div v-if="recentPrompts.length > (indexStore.isMobile ? 1 : 2)" class="text-xs text-purple-500 font-medium group-hover:text-purple-600 transition-colors">
                    +{{ recentPrompts.length - (indexStore.isMobile ? 1 : 2) }} 更多
                  </div>
                </div>
              </div>
            </div>

            <!-- 收件箱卡片 -->
            <div @click="$router.push('/inbox')" class="border border-gray-200 dark:border-gray-800 rounded-2xl p-3 md:p-5 bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 shadow-sm hover:shadow-md transition-all duration-300 hover:translate-y-[-2px] cursor-pointer h-28 md:h-36 flex flex-col group">
              <div class="flex items-center mb-2 md:mb-3">
                <Icon icon="tabler:mail" class="mr-2 text-green-500 group-hover:text-green-600 w-4 h-4 transition-colors" />
                <h3 class="text-xs md:text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">收件箱</h3>
                <span v-if="unreadCount > 0" class="ml-1 md:ml-2 px-1 md:px-1.5 py-0.5 text-xs bg-red-500 text-white rounded-full flex-shrink-0">{{ unreadCount }}</span>
              </div>

              <div class="flex-1 overflow-hidden">
                <div v-if="loadingNotifications" class="text-xs text-gray-500 flex items-center">
                  <div class="w-1.5 h-1.5 bg-green-400 rounded-full mr-2 animate-pulse flex-shrink-0"></div>
                  <span class="truncate">加载中...</span>
                </div>
                <div v-else-if="unreadNotifications.length === 0" class="text-xs text-gray-500 flex items-center">
                  <div class="w-1.5 h-1.5 bg-gray-300 rounded-full mr-2 flex-shrink-0"></div>
                  <span class="truncate">暂无内容</span>
                </div>
                <div v-else class="space-y-1 md:space-y-1.5">
                  <div v-for="(notification, index) in unreadNotifications.slice(0, indexStore.isMobile ? 1 : 2)" :key="notification.id" 
                       class="text-xs text-gray-600 dark:text-gray-400 flex items-start">
                    <div class="w-1 h-1 bg-green-400 rounded-full mr-2 mt-1.5 flex-shrink-0"></div>
                    <span class="line-clamp-2 leading-relaxed">{{ notification.title || '无标题' }}</span>
                  </div>
                  <div v-if="unreadNotifications.length > (indexStore.isMobile ? 1 : 2)" class="text-xs text-green-500 font-medium group-hover:text-green-600 transition-colors">
                    +{{ unreadNotifications.length - (indexStore.isMobile ? 1 : 2) }} 更多
                  </div>
                </div>
              </div>
            </div>

            <!-- 产品通知卡片 - 移动端放到下一行 -->
            <div @click="showUpdateNotification = true" class="border border-gray-200 dark:border-gray-800 rounded-2xl p-3 md:p-5 bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 shadow-sm hover:shadow-md transition-all duration-300 hover:translate-y-[-2px] cursor-pointer relative h-28 md:h-36 flex flex-col group col-span-2 md:col-span-1">
              <div class="flex items-center mb-2 md:mb-3">
                <Icon icon="tabler:bell" class="mr-2 text-amber-500 group-hover:text-amber-600 w-4 h-4 transition-colors" />
                <h3 class="text-xs md:text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">产品通知</h3>
                <!-- 新版本提示小红点 -->
                <span v-if="hasNewVersionUpdate" class="ml-1 md:ml-2 w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse flex-shrink-0"></span>
              </div>

              <div class="flex-1 overflow-hidden">
                <div class="space-y-1 md:space-y-1.5">
                  <div v-for="(update, index) in recentUpdates.slice(0, indexStore.isMobile ? 1 : 3)" :key="index" 
                       class="text-xs text-gray-600 dark:text-gray-400 flex items-start">
                    <div class="w-1 h-1 bg-amber-400 rounded-full mr-2 mt-1.5 flex-shrink-0"></div>
                    <span class="line-clamp-1 leading-relaxed">{{ update.title }}</span>
                  </div>
                  <div v-if="recentUpdates.length > (indexStore.isMobile ? 1 : 3)" class="text-xs text-amber-500 font-medium group-hover:text-amber-600 transition-colors">
                    +{{ recentUpdates.length - (indexStore.isMobile ? 1 : 3) }} 更多
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 作品列表区域 -->
    <div class="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-12">
        <!-- 筛选栏 -->
        <div class="flex flex-wrap items-center justify-between mb-4 md:mb-8 gap-2 md:gap-4">
          <div class="flex flex-wrap items-center gap-2 md:gap-3">
            <button class="px-3 py-1.5 md:px-4 md:py-2 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 rounded-lg text-xs md:text-sm transition-colors">
              全部作品
            </button>
          </div>

          <div class="flex items-center">
            <span class="text-xs md:text-sm text-gray-500 dark:text-gray-400 mr-2">共 {{ novels.length }} 部作品</span>
          </div>
        </div>

      <div v-if="loading" class="flex justify-center py-8 md:py-12">
        <div class="animate-spin rounded-full h-8 w-8 md:h-12 md:w-12 border-t-2 border-b-2 border-gray-900 dark:border-gray-100"></div>
      </div>

      <!-- 作品列表 -->
      <div v-else-if="novels.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        <NovelCard
          v-for="novel in novels"
          :key="novel.novelId"
          :novel="novel"
          :novel-types="novelTypes"
          @deleted="handleNovelDeleted"
          @edit="handleEdit"
        />
      </div>
      
      <div v-else class="flex flex-col items-center justify-center py-10 md:py-16">
        <Icon icon="tabler:notebook-off" class="text-4xl md:text-6xl text-gray-300 dark:text-gray-700 mb-3 md:mb-4" />
        <p class="text-sm md:text-base text-gray-500 dark:text-gray-400">暂无作品</p>
        <button @click="$router.push('/novel/save')" 
                class="mt-3 md:mt-4 px-4 py-2 md:px-6 md:py-2 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 rounded-lg text-sm md:text-base">
          开始创作
        </button>
      </div>

      <!-- 分页 -->
      <div v-if="total > pageSize" class="mt-8 md:mt-12 flex justify-center">
        <!-- <el-pagination
          v-model:current-page="currentPage"
          :total="total"
          :page-size="pageSize"
          @current-change="handlePageChange"
          background
          layout="prev, pager, next"
          :small="indexStore.isMobile"
        /> -->
        <a-pagination
          v-model:current="currentPage"
          :total="total"
          :pageSize="pageSize"
          @change="handlePageChange"
          :size="indexStore.isMobile ? 'small' : 'default'"
          show-less-items 
        />
      </div>
    </div>

    <!-- 产品通知弹窗 -->
    <UpdateNotificationModal
      v-model:visible="showUpdateNotification"
      :autoCheck="false"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { message, Pagination as APagination } from 'ant-design-vue'
import NovelCard from './NovelCard.vue'
import { useRouter } from 'vue-router'
import { Icon } from "@iconify/vue"
import { useIndexStore } from '@/stores/index'
import { useNovelStore } from '@/stores/novelStore'
import { useNotificationStore } from '@/stores/notificationStore'
import { getMarketPrompts } from '@/api/prompt.js'
import { notificationAPI } from '@/api/notification'
import UpdateNotificationModal from '@/components/ui/UpdateNotificationModal.vue'
import { getRecentUpdates } from '@/data/updateNotifications.js'

const router = useRouter()
const indexStore = useIndexStore()
const novelStore = useNovelStore()
const notificationStore = useNotificationStore()

// 列表数据
const novels = computed(() => novelStore.novels)
const total = computed(() => novelStore.total)
const loading = computed(() => novelStore.loading)
const currentPage = computed(() => novelStore.currentPage)
const pageSize = computed(() => novelStore.pageSize)
// 小说类型列表
const novelTypes = computed(() => novelStore.novelTypes)

// 新增状态
const recentPrompts = ref([])
const loadingPrompts = ref(false)
const recentNotifications = ref([])
const loadingNotifications = ref(false)
const showUpdateNotification = ref(false)
const hasNewVersionUpdate = ref(false)

// 获取最新的产品更新内容
const recentUpdates = computed(() => getRecentUpdates(3))

// 未读消息数量
const unreadCount = computed(() => notificationStore.unreadCount)

// 未读通知列表
const unreadNotifications = computed(() => {
  return recentNotifications.value.filter(notification => !notification.isRead)
})

// 获取小说类型列表
const fetchNovelTypes = async () => {
  try {
    await novelStore.fetchNovelTypes()
  } catch (error) {
    console.error('获取小说类型失败:', error)
  }
}

// 获取小说列表
const fetchNovels = async () => {
  try {
    await novelStore.fetchNovels()
  } catch (error) {
    message.error('获取小说列表失败')
  }
}

// 处理分页变化
const handlePageChange = (page) => {
  novelStore.setPage(page)
  fetchNovels()
}

// 处理编辑
const handleEdit = (novel) => {
  // 导航到编辑页面
  router.push(`/novel/save/${novel.novelId}`)
}

// 获取当前日期格式化
const formattedDate = computed(() => {
  const now = new Date()
  return now.getFullYear() + '年' + (now.getMonth() + 1) + '月' + now.getDate() + '日'
})

// 计算创作天数
const getDaysSinceFirstNovel = () => {
  if (!novels.value || novels.value.length === 0) return 0
  
  // 找到最早的创作时间
  const firstNovelTime = Math.min(...novels.value.map(novel => novel.createTime))
  const firstDate = new Date(firstNovelTime)
  const now = new Date()
  
  // 计算相差的天数
  const diffTime = Math.abs(now - firstDate)
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  
  return diffDays || 1 // 至少返回1天
}

// 计算创作年份范围
const getCreationYearRange = () => {
  if (!novels.value || novels.value.length === 0) return '无作品';
  
  const years = novels.value.map(novel => new Date(novel.createTime).getFullYear());
  const startYear = Math.min(...years);
  const endYear = Math.max(...years);
  
  return startYear === endYear ? `${startYear}年` : `${startYear}-${endYear}年`;
}

// 处理小说删除
const handleNovelDeleted = () => {
  // 直接刷新列表即可，列表API会返回正确的总数
  fetchNovels()
}

// 获取最新提示词
const fetchRecentPrompts = async () => {
  loadingPrompts.value = true
  try {
    const res = await getMarketPrompts({
      current: 1,
      size: 3,
      sortBy: 'newest'
    })
    if (res.code === 200 && res.data) {
      recentPrompts.value = res.data.records || []
    }
  } catch (error) {
    console.error('获取最新提示词失败:', error)
  } finally {
    loadingPrompts.value = false
  }
}

// 获取最新通知
const fetchRecentNotifications = async () => {
  loadingNotifications.value = true
  try {
    const res = await notificationAPI.getList({})
    if (res.code === 200 && res.data) {
      recentNotifications.value = (res.data || []).slice(0, 3)
    }
  } catch (error) {
    console.error('获取最新通知失败:', error)
  } finally {
    loadingNotifications.value = false
  }
}





onMounted(() => {
  fetchNovelTypes() // 获取小说类型列表
  fetchNovels()
  fetchRecentPrompts() // 获取最新提示词
  fetchRecentNotifications() // 获取最新通知
  // 获取未读消息数量
  if (notificationStore) {
    notificationStore.fetchUnreadCount()
  }
})
</script>

<style scoped>
/* 平滑过渡 */
.transition-colors {
  transition-property: background-color, border-color, color;
  transition-duration: 200ms;
}

.transition-shadow {
  transition-property: box-shadow;
  transition-duration: 200ms;
}

/* 文本截断 */
.line-clamp-1 {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.line-clamp-3 {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.truncate {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
