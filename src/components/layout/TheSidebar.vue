<template>
  <div v-bind="attrs" class="fixed md:relative inset-y-0 left-0 z-30 transition-all duration-300 ease-in-out sidebar-component group"
       :class="[
         'bg-[#F8F8F7] dark:bg-gray-900 h-full border-r border-gray-100 dark:border-gray-800 flex flex-col',
         indexStore.isMobile && !indexStore.sidebarOpen ? '-translate-x-full' : 'translate-x-0',
         indexStore.isMobile ? 'w-[85vw] max-w-[300px] shadow-xl' : indexStore.sidebarCompact ? 'w-16' : 'w-64'
       ]">
    
    <!-- 绝对定位的收起/展开按钮 -->
    <button v-if="!indexStore.isMobile"
            @click="indexStore.toggleSidebarCompact()" 
            class="absolute top-10 -right-3 p-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full shadow-md
                   hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200
                   opacity-0 group-hover:opacity-100 z-40"
            :title="indexStore.sidebarCompact ? '展开侧边栏' : '收起侧边栏'">
      <Icon :icon="indexStore.sidebarCompact ? 'tabler:chevrons-right' : 'tabler:chevrons-left'" 
            class="w-4 h-4 text-gray-600 dark:text-gray-400" />
    </button>
    <!-- 顶部统计信息和创建按钮 -->
    <div class="border-b border-gray-200 dark:border-gray-700 overflow-hidden"
         :class="indexStore.sidebarCompact ? 'px-2 py-3 h-16' : 'px-4 py-3 h-16'">
      <div v-if="!indexStore.sidebarCompact" class="flex items-center justify-between h-10 transition-opacity duration-300"
           :class="indexStore.sidebarCompact ? 'opacity-0' : 'opacity-100'">
        <div class="flex items-center gap-2 min-w-0">
          <span class="text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap flex-shrink-0">
            {{ isWritePage ? '文章数量' : '作品总数' }}
          </span>
          <span class="text-lg font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap flex-shrink-0">
            {{ total }}
          </span>
        </div>

        <!-- 创建按钮 -->
        <button v-if="!isWritePage"
                @click="$router.push('/novel/save')"
                class="px-3 py-1.5 text-sm font-medium
                       text-white
                       bg-gray-600 hover:bg-gray-700
                       dark:bg-gray-700 dark:hover:bg-gray-600
                       rounded-full transition-colors
                       flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 h-8">
          <Icon icon="tabler:plus" class="w-4 h-4 flex-shrink-0" />
          <span class="flex-shrink-0">新作品</span>
        </button>
        <button v-else
                @click="handleCreateChapter"
                class="px-3 py-1.5 text-sm font-medium
                       text-white
                       bg-gray-600 hover:bg-gray-700
                       dark:bg-gray-700 dark:hover:bg-gray-600
                       rounded-full transition-colors
                       flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 h-8">
          <Icon icon="tabler:plus" class="w-4 h-4 flex-shrink-0" />
          <span class="flex-shrink-0">新建</span>
        </button>
      </div>
      
      <!-- 紧凑模式下的创建按钮 -->
      <div v-else class="flex justify-center items-center h-10">
        <button v-if="!isWritePage"
                @click="$router.push('/novel/save')"
                class="p-2 text-white bg-gray-600 hover:bg-gray-700
                       dark:bg-gray-700 dark:hover:bg-gray-600
                       rounded-lg transition-colors flex-shrink-0 w-8 h-8 flex items-center justify-center"
                title="新作品">
          <Icon icon="tabler:plus" class="w-4 h-4 flex-shrink-0" />
        </button>
        <button v-else
                @click="handleCreateChapter"
                class="p-2 text-white bg-gray-600 hover:bg-gray-700
                       dark:bg-gray-700 dark:hover:bg-gray-600
                       rounded-lg transition-colors flex-shrink-0 w-8 h-8 flex items-center justify-center"
                title="新建">
          <Icon icon="tabler:plus" class="w-4 h-4 flex-shrink-0" />
        </button>
      </div>
    </div>

    <!-- 小说列表 -->
    <div class="flex-1 overflow-y-auto py-3">
      <!-- 导航按钮 -->
      <div :class="indexStore.sidebarCompact ? 'px-2' : 'px-3'" class="mb-1">
        <div @click="$router.push('/novel')"
             class="mx-1 rounded-lg hover:bg-[#F0F0EF] dark:hover:bg-gray-800
                    cursor-pointer transition-colors flex items-center h-9 overflow-hidden"
             :class="indexStore.sidebarCompact ? 'px-2 justify-center' : 'px-3 gap-2'"
             :title="indexStore.sidebarCompact ? '首页' : ''">
          <Icon icon="tabler:home" class="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
          <span v-if="!indexStore.sidebarCompact" 
                class="text-sm font-medium text-gray-500 dark:text-gray-100 transition-opacity duration-300 whitespace-nowrap flex-shrink-0"
                :class="indexStore.sidebarCompact ? 'opacity-0' : 'opacity-100'">首页</span>
        </div>
      </div>

      <!-- 收件箱按钮 -->
      <div :class="indexStore.sidebarCompact ? 'px-2' : 'px-3'" class="mb-1">
        <div @click="$router.push('/inbox')"
             class="mx-1 rounded-lg relative hover:bg-[#F0F0EF] dark:hover:bg-gray-800
                    cursor-pointer transition-colors flex items-center h-9 overflow-hidden"
             :class="indexStore.sidebarCompact ? 'px-2 justify-center' : 'px-3 justify-between gap-2'"
             :title="indexStore.sidebarCompact ? '收件箱' : ''">
          
          <!-- 未读数量角标 -->
          <span v-if="notificationStore.unreadCount > 0" 
                class="absolute -top-0.5 -left-0.5 px-1 py-px text-[9px] leading-none font-medium text-white bg-red-500 rounded-full z-10">
            {{ notificationStore.unreadCount > 99 ? '99+' : notificationStore.unreadCount }}
          </span>
          
          <div class="flex items-center" :class="indexStore.sidebarCompact ? '' : 'gap-2 flex-1 min-w-0'">
            <Icon icon="tabler:mail" class="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
            <span v-if="!indexStore.sidebarCompact" 
                  class="text-sm font-medium text-gray-500 dark:text-gray-100 whitespace-nowrap flex-shrink-0 transition-opacity duration-300"
                  :class="indexStore.sidebarCompact ? 'opacity-0' : 'opacity-100'">收件箱</span>
          </div>
        </div>
      </div>

      <!-- 提示词大厅 -->
      <div :class="indexStore.sidebarCompact ? 'px-2' : 'px-3'" class="mb-1">
        <div @click="$router.push('/prompt-tool')"
             class="mx-1 rounded-lg hover:bg-[#F0F0EF] dark:hover:bg-gray-800
                    cursor-pointer transition-colors flex items-center h-9 overflow-hidden"
             :class="indexStore.sidebarCompact ? 'px-2 justify-center' : 'px-3 gap-2'"
             :title="indexStore.sidebarCompact ? '提示词大厅' : ''">
          <Icon icon="tabler:terminal-2" class="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
          <span v-if="!indexStore.sidebarCompact" 
                class="text-sm font-medium text-gray-500 dark:text-gray-100 whitespace-nowrap flex-shrink-0 transition-opacity duration-300"
                :class="indexStore.sidebarCompact ? 'opacity-0' : 'opacity-100'">
            提示词大厅
          </span>
        </div>
      </div>

      <!-- 文档手册 -->
      <div :class="indexStore.sidebarCompact ? 'px-2' : 'px-3'" class="mb-1">
        <div @click="openDocumentManual"
             class="mx-1 rounded-lg hover:bg-[#F0F0EF] dark:hover:bg-gray-800
                    cursor-pointer transition-colors flex items-center h-9 overflow-hidden"
             :class="indexStore.sidebarCompact ? 'px-2 justify-center' : 'px-3 gap-2'"
             :title="indexStore.sidebarCompact ? '文档手册' : ''">
          <Icon icon="tabler:book" class="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
          <span v-if="!indexStore.sidebarCompact" 
                class="text-sm font-medium text-gray-500 dark:text-gray-100 whitespace-nowrap flex-shrink-0 transition-opacity duration-300"
                :class="indexStore.sidebarCompact ? 'opacity-0' : 'opacity-100'">
            文档手册
          </span>
        </div>
      </div>

      <!-- AI使用指南按钮 -->
      <!--
      <div class="px-3 mb-1">
        <div @click="openAIGuide" 
             class="mx-1 px-3 py-2 rounded-lg
                   hover:bg-[#F0F0EF] dark:hover:bg-gray-800
                   cursor-pointer transition-colors flex items-center justify-between">
          <div class="flex items-center gap-2">
            <Icon icon="tabler:book" class="w-5 h-5 text-gray-400 dark:text-gray-500" />
            <span class="text-sm font-medium text-gray-500 dark:text-gray-100">
              字在使用指南
            </span>
          </div>
          <Icon icon="tabler:external-link" class="w-3.5 h-3.5 text-gray-400" />
        </div>
      </div>
      -->

      

      <!-- 会员计划按钮 -->
      <div :class="indexStore.sidebarCompact ? 'px-2' : 'px-3'" class="mb-1">
        <div @click="handleShowMembership" 
             class="mx-1 rounded-lg hover:bg-[#F0F0EF] dark:hover:bg-gray-800
                    cursor-pointer transition-colors flex items-center h-9 overflow-hidden"
             :class="indexStore.sidebarCompact ? 'px-2 justify-center' : 'px-3 gap-2'"
             :title="indexStore.sidebarCompact ? '会员计划' : ''">
          <Icon icon="tabler:crown" class="w-5 h-5 text-amber-500 flex-shrink-0" />
          <span v-if="!indexStore.sidebarCompact" 
                class="text-sm font-medium text-gray-500 dark:text-gray-100 whitespace-nowrap flex-shrink-0 transition-opacity duration-300"
                :class="indexStore.sidebarCompact ? 'opacity-0' : 'opacity-100'">会员计划</span>
        </div>
      </div>

      <!-- 列表区域 -->
      <template v-if="!isWritePage">
        <NovelList ref="novelListRef" />
      </template>
      <template v-else>
        <!-- 写作模式下的导航区 -->
        <div :class="indexStore.sidebarCompact ? 'px-2 py-3' : 'px-2 py-3'" class="border-b border-gray-200 dark:border-gray-700">
          <div v-if="!indexStore.sidebarCompact" class="mx-1 px-2 py-2 rounded-lg flex items-center justify-between h-9 overflow-hidden">
            <div class="flex items-center gap-2 min-w-0 flex-1">
              <span class="text-xs text-gray-500 dark:text-gray-400 truncate">
                当前选中：{{ currentChapterTitle || editor.novel?.title }}
              </span>
            </div>
            <button @click="$router.push('/novel')"
                    class="flex items-center gap-1 px-2 py-1 flex-shrink-0
                           text-gray-500 dark:text-gray-400
                           hover:bg-gray-100 dark:hover:bg-gray-800
                           rounded transition-colors whitespace-nowrap">
              <Icon icon="tabler:arrow-left" class="w-4 h-4 flex-shrink-0" />
              <span class="text-xs flex-shrink-0">返回</span>
            </button>
          </div>
          
          <!-- 紧凑模式下只显示返回按钮 -->
          <div v-else class="flex justify-center">
            <button @click="$router.push('/novel')"
                    class="p-2 text-gray-500 dark:text-gray-400
                           hover:bg-gray-100 dark:hover:bg-gray-800
                           rounded-lg transition-colors"
                    title="返回小说列表">
              <Icon icon="tabler:arrow-left" class="w-4 h-4" />
            </button>
          </div>
        </div>
        <ChapterList />
      </template>
    </div>
    
    <!-- 个人信息 -->
    <div class="border-t border-gray-200 dark:border-gray-700" v-if="auth.isLoggedIn">
      <div @click="showUserDetail = true" 
           class="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
           :class="indexStore.sidebarCompact ? 'px-2 py-3 flex justify-center' : 'px-4 py-3 flex items-center justify-between'"
           :title="indexStore.sidebarCompact ? auth.userInfo?.username || '用户' : ''">
                 <div v-if="!indexStore.sidebarCompact" class="flex items-center gap-2.5 min-w-0 overflow-hidden">
           <div class="h-8 w-8 flex items-center justify-center rounded-full bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 text-gray-500 dark:text-gray-400 flex-shrink-0">
             <span class="text-sm font-medium">{{ auth.userInfo?.username?.charAt(0)?.toUpperCase() || 'U' }}</span>
           </div>
           <div class="min-w-0 flex-1">
             <div class="text-sm font-medium text-gray-900 dark:text-gray-100 truncate whitespace-nowrap">{{ auth.userInfo?.username || '未知用户' }}</div>
             <div class="flex flex-col gap-1">
               <span class="text-xs whitespace-nowrap truncate" 
                     :class="auth.userInfo?.subscriptionPlan === 'premium' ? 'text-blue-500 dark:text-blue-400 font-medium' : 'text-gray-500 dark:text-gray-400'">
                 {{ auth.userInfo?.subscriptionPlan || 'free' }}
               </span>
               <div @click.stop="showContactInfo = true" class="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-700 dark:hover:text-gray-300 whitespace-nowrap">
                 <span class="truncate">联系客服</span>
               </div>
             </div>
           </div>
         </div>
        
        <!-- 紧凑模式下只显示头像 -->
        <div v-else class="h-8 w-8 flex items-center justify-center rounded-full bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 text-gray-500 dark:text-gray-400">
          <span class="text-sm font-medium">{{ auth.userInfo?.username?.charAt(0)?.toUpperCase() || 'U' }}</span>
        </div>
        
        <Icon v-if="!indexStore.sidebarCompact" icon="tabler:chevron-right" class="w-4 h-4 text-gray-400" />
      </div>
    </div>
    
    <!-- 自定义用户详情弹窗 -->
    <Teleport to="body">
      <div v-if="showUserDetail" class="fixed inset-0 z-50 flex items-center justify-center">
        <!-- 背景遮罩 -->
        <div class="absolute inset-0 bg-black/50 dark:bg-black/70" @click="showUserDetail = false"></div>
        
        <!-- 弹窗内容 -->
        <div class="relative bg-white dark:bg-gray-900 w-80 max-w-[90vw] rounded-xl shadow-2xl overflow-hidden transform transition-all">
          <!-- 关闭按钮 -->
          <button @click="showUserDetail = false" class="absolute top-3 right-3 p-1 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 z-10">
            <Icon icon="tabler:x" class="w-5 h-5" />
          </button>
          
          <div class="flex flex-col">
            <!-- 用户基本信息 -->
            <div class="flex flex-col items-center pt-6 pb-4 mb-4 border-b border-gray-100 dark:border-gray-800">
              <div class="h-16 w-16 flex items-center justify-center rounded-full bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 text-gray-600 dark:text-gray-300 mb-3">
                <span class="text-2xl font-medium">{{ auth.userInfo?.username?.charAt(0)?.toUpperCase() || 'U' }}</span>
              </div>
              <div class="text-lg font-medium text-gray-900 dark:text-gray-100 mb-1">{{ auth.userInfo?.username }}</div>
              <div>
                <span class="text-sm" 
                      :class="auth.userInfo?.subscriptionPlan === 'premium' ? 'text-blue-500 dark:text-blue-400 font-medium' : 'text-gray-500 dark:text-gray-400'">
                  {{ auth.userInfo?.subscriptionPlan || 'free' }}
                </span>
              </div>
            </div>
            
            <!-- 用户额度信息 -->
            <div class="flex flex-col gap-3 px-5 pb-5">
              <div class="flex items-center justify-between px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800">
                <span class="text-sm text-gray-600 dark:text-gray-300">快速额度</span>
                <span class="text-sm font-medium text-gray-900 dark:text-gray-100">{{ auth.userInfo?.llmQuota || 0 }}</span>
              </div>
              
              <div v-if="auth.userInfo?.membershipActive && auth.userInfo?.subscriptionEndDate" 
                   class="flex items-center justify-between px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800">
                <span class="text-sm text-gray-600 dark:text-gray-300">会员到期</span>
                <span class="text-sm font-medium text-gray-900 dark:text-gray-100">{{ formatDate(auth.userInfo.subscriptionEndDate) }}</span>
              </div>
              
              <!-- 操作按钮 -->
              <div class="flex flex-col gap-2 mt-2">
                <button @click="handleLogout" 
                        class="w-full py-2 px-4 rounded-lg bg-white dark:bg-gray-800 text-red-500 border border-red-200 dark:border-red-800 
                              hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-sm font-medium">
                  退出登录
                </button>
                <button @click="showUserDetail = false" 
                        class="w-full py-2 px-4 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300
                              hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-sm">
                  关闭
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>

  <!-- 移动端蒙层 -->
  <div v-if="indexStore.isMobile && indexStore.sidebarOpen" 
       @click="indexStore.toggleSidebar()" 
       class="fixed inset-0 bg-black/30 dark:bg-black/50 z-20 md:hidden transition-opacity duration-300 ease-in-out">
  </div>
  
  <!-- 一键成文弹窗 -->
  <OneClickWritingModal v-model:visible="showOneClickWriting" />
  
  <!-- 联系客服弹窗 -->
  <Teleport to="body">
    <div v-if="showContactInfo" class="fixed inset-0 z-50 flex items-center justify-center">
      <!-- 背景遮罩 -->
      <div class="absolute inset-0 bg-black/50 dark:bg-black/70" @click="showContactInfo = false"></div>
      
      <!-- 弹窗内容 -->
      <div class="relative bg-white dark:bg-gray-900 w-80 max-w-[90vw] rounded-xl shadow-2xl overflow-hidden transform transition-all">
        <!-- 关闭按钮 -->
        <button @click="showContactInfo = false" class="absolute top-3 right-3 p-1 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 z-10">
          <Icon icon="tabler:x" class="w-5 h-5" />
        </button>
        
        <div class="p-6">
          <h3 class="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">联系客服</h3>
          <div class="flex items-center gap-3 mb-4">
            <Icon icon="tabler:brand-qq" class="w-6 h-6 text-blue-500" />
            <div>
              <div class="text-sm text-gray-600 dark:text-gray-400 mb-1">QQ客服</div>
              <div class="text-base font-medium text-gray-900 dark:text-gray-100">1021587694</div>
            </div>
          </div>
          <button @click="showContactInfo = false" 
                  class="w-full py-2 px-4 mt-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300
                        hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-sm">
            关闭
          </button>
        </div>
      </div>
    </div>
  </Teleport>
  
  
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick, useAttrs } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useEditorStore } from '@/stores/editorStore'
import { useAuthStore } from '@/stores/authStore'
import { usePaymentStore } from '@/stores/paymentStore'
import { useIndexStore } from '@/stores/index'
import { useNotificationStore } from '@/stores/notificationStore'
import { useNovelStore } from '@/stores/novelStore'
import { message } from 'ant-design-vue'
import { Icon } from "@iconify/vue"
import NovelList from './NovelList.vue'
import ChapterList from './ChapterList.vue'
import OneClickWritingModal from '@/components/ui/OneClickWritingModal.vue'
 

const route = useRoute()
const router = useRouter()
const editor = useEditorStore()
const auth = useAuthStore()
const paymentStore = usePaymentStore()
const indexStore = useIndexStore()
const notificationStore = useNotificationStore()
const novelStore = useNovelStore()
const novelListRef = ref(null)
const showUserDetail = ref(false)
const showOneClickWriting = ref(false)
const showContactInfo = ref(false) // 联系客服弹窗显示状态
const attrs = useAttrs()

// 作品总数
const total = computed(() => {
  // 如果在写作页面，返回章节数量
  if (isWritePage.value) {
    return editor.chapters?.length || 0
  }
  
  // 否则使用全局小说总数
  return novelStore.total
})

// 当前选中章节标题
const currentChapterTitle = computed(() => {
  if (!editor.currentChapterId || !editor.chapters) return ''
  const currentChapter = editor.chapters.find(chapter => chapter.chapterId === editor.currentChapterId)
  return currentChapter?.title || ''
})

// 监听路由变化，刷新总数
watch(() => route.path, async (newPath) => {
  // 如果是小说列表页面，刷新小说总数
  if (newPath === '/novel') {
    await novelStore.refreshNovelCount()
  }
})

// 新增代码，强化监听novelStore的变化
// 监听路由变化，刷新总数
watch(() => route.path, async (newPath) => {
  // 每次路由变化，都刷新小说总数（不仅限于/novel路径）
  if (auth.isLoggedIn) {
    await novelStore.refreshNovelCount()
  }
})

// 修改为简化版本
// 在路由变化到小说列表页面时初始化一次数据
watch(() => route.path, (newPath) => {
  // 如果是小说列表页面并且用户已登录，获取一次小说列表数据
  if (newPath === '/novel' && auth.isLoggedIn && !novelStore.novels.length) {
    novelStore.fetchNovels()
  }
})

 

// 监听窗口大小变化
onMounted(async () => {
  // 初始化移动检测
  indexStore.initMobileDetection()
  // 如果用户已登录，尝试获取一次未读数量和小说总数
  if(auth.isLoggedIn) {
    notificationStore.fetchUnreadCount()
    await novelStore.refreshNovelCount()
  }
})

 

// 判断是否在写作页面
const isWritePage = computed(() => route.path.includes('/novel/write/'))

// 判断用户是否是会员
const isMember = computed(() => {
  return auth.userInfo?.subscriptionPlan === 'premium' && auth.userInfo?.membershipActive
})

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// 处理退出登录
const handleLogout = () => {
  auth.logout()
  showUserDetail.value = false
  message.success('已退出登录')
  
  // 直接返回首页
  router.push('/')
}

// 监听showUserDetail，在打开时刷新用户信息
watch(showUserDetail, (newVal) => {
  if (newVal === true) {
    // 打开用户详情时刷新用户信息
    auth.fetchUserInfo()
  }
})

// 监听路由变化，设置 novelId 并获取小说信息
watch(() => route.params.novelId, async (newNovelId) => {
  if (newNovelId && isWritePage.value) {
    editor.novelId = newNovelId
    await editor.fetchNovel(newNovelId)
  }
}, { immediate: true })

// 处理创建章节
const handleCreateChapter = async () => {
  try {
    const res = await editor.createChapter(editor.novelId)
    message.success('创建成功')
  } catch (error) {
    message.error('创建失败')
  }
}

// 处理显示会员计划
const handleShowMembership = () => {
  paymentStore.openMemberDialog()
}

// 处理打开AI使用指南
const openAIGuide = () => {
  // 打开飞书链接
  window.open('https://lcnj2qdqexs2.feishu.cn/wiki/GSE1wZkvrijwwXkvmqhcOO83n4c', '_blank')
}

// 处理打开文档手册
const openDocumentManual = () => {
  // 打开飞书链接
  window.open('https://lcnj2qdqexs2.feishu.cn/wiki/GSE1wZkvrijwwXkvmqhcOO83n4c', '_blank')
}

// 处理一键成文
const openOneClickWriting = () => {
  // 显示一键成文弹窗
  showOneClickWriting.value = true
}
</script>

<style scoped>
/* 移除 Collapse 组件的所有背景色和边框 */
/* Element UI 相关样式已移除，这些组件已替换为 Ant Design Vue */

/* 优化滚动条样式 */
/* .overflow-y-auto {
  scrollbar-width: thin;
  scrollbar-color: rgba(156, 163, 175, 0.5) transparent;
}

.overflow-y-auto::-webkit-scrollbar {
  width: 6px;
}

.overflow-y-auto::-webkit-scrollbar-track {
  background: transparent;
}

.overflow-y-auto::-webkit-scrollbar-thumb {
  background-color: rgba(156, 163, 175, 0.5);
  border-radius: 3px;
} */

.premium-text {
  background: linear-gradient(90deg, #1a75ff, #42a5f5);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  font-weight: 600;
}

/* 必看指南文字渐变效果 */
.guide-text {
  background: linear-gradient(90deg, #1a75ff, #42a5f5);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  font-weight: 600;
}

/* 自定义弹窗动画 */
.fixed {
  animation: fadeIn 0.15s ease-out;
}

.fixed .bg-white {
  animation: slideUp 0.2s ease-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes slideUp {
  from {
    transform: translateY(20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}
</style>
