<template>
  <a-modal
    v-model:open="visible"
    title=""
    :footer="null"
    width="680px"
    :centered="true"
    :maskClosable="true"
    class="update-notification-modal"
  >
    <!-- 自定义header -->
    <div class="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-gray-700">
      <!-- <div class="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
        <Icon icon="tabler:rocket" class="w-6 h-6 text-white" />
      </div> -->
      <div>
        <h2 class="text-xl font-bold text-gray-900 dark:text-gray-100">产品更新通知</h2>
        <p class="text-sm text-gray-500 dark:text-gray-400 mt-0.5">了解最新功能和改进</p>
      </div>
    </div>

    <!-- 更新内容时间线 -->
    <div class="space-y-6 max-h-[500px] overflow-y-auto pr-2">
      <div v-for="(update, index) in updates" :key="index" class="relative">
        <!-- 时间线连接线 -->
        <div v-if="index !== updates.length - 1" 
             class="absolute left-5 top-12 w-0.5 h-full bg-gradient-to-b from-blue-200 to-purple-200 dark:from-blue-800 dark:to-purple-800"></div>
        
        <div class="flex gap-4">
          <!-- 版本图标 -->
          <div class="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center"
               :class="getVersionIconClass(update.type)">
            <Icon :icon="getVersionIcon(update.type)" class="w-5 h-5" />
          </div>
          
          <!-- 更新内容 -->
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2 mb-2">
              <span class="font-semibold text-gray-900 dark:text-gray-100">{{ update.version }}</span>
              <span class="px-2 py-0.5 text-xs rounded-full font-medium"
                    :class="getUpdateTypeClass(update.type)">
                {{ getUpdateTypeText(update.type) }}
              </span>
              <span class="text-xs text-gray-500 dark:text-gray-400">{{ update.date }}</span>
            </div>
            
            <h3 class="font-medium text-gray-800 dark:text-gray-200 mb-2">{{ update.title }}</h3>
            
            <!-- 功能列表 -->
            <ul class="space-y-2 mb-4">
              <li v-for="(feature, fIndex) in update.features" :key="fIndex" 
                  class="flex items-start gap-2 text-sm">
                <div class="w-1.5 h-1.5 rounded-full bg-blue-400 mt-2 flex-shrink-0"></div>
                <span class="text-gray-600 dark:text-gray-300">{{ feature }}</span>
              </li>
            </ul>
            
            <!-- 更新亮点 -->
            <div v-if="update.highlights" class="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg p-3 mb-3">
              <div class="flex items-center gap-2 mb-2">
                <Icon icon="tabler:star" class="w-4 h-4 text-amber-500" />
                <span class="text-sm font-medium text-gray-800 dark:text-gray-200">亮点功能</span>
              </div>
              <p class="text-sm text-gray-600 dark:text-gray-300">{{ update.highlights }}</p>
            </div>
            
            <!-- 使用提示 -->
            <div v-if="update.tips" class="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
              <div class="flex items-center gap-2 mb-1">
                <Icon icon="tabler:lightbulb" class="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span class="text-sm font-medium text-amber-800 dark:text-amber-400">使用提示</span>
              </div>
              <p class="text-sm text-amber-700 dark:text-amber-300">{{ update.tips }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部操作区 -->
    <div class="flex items-center justify-between mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
      <div class="text-sm text-gray-500 dark:text-gray-400">
        更多功能正在开发中，敬请期待！
      </div>
      <div class="flex gap-3">
    
        <a-button @click="visible = false" type="primary" size="small">
          我已知晓，不在提示
        </a-button>
      </div>
    </div>
  </a-modal>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { Icon } from "@iconify/vue"
import { Modal as AModal, Button as AButton, message } from 'ant-design-vue'
import { updateNotifications } from '@/data/updateNotifications.js'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  autoCheck: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:visible'])

const visible = computed({
  get: () => props.visible,
  set: (val) => {
    emit('update:visible', val)
    // 当关闭弹窗时，记录用户已查看最新版本
    if (!val) {
      markLatestVersionAsViewed()
    }
  }
})

// 从数据文件导入更新通知
const updates = ref(updateNotifications)

// 本地存储键名
const VIEWED_VERSION_KEY = 'zizai_viewed_version'

// 获取最新版本号
const getLatestVersion = () => {
  return updates.value[0]?.version || 'v1.0.0'
}

// 获取已查看的版本号
const getViewedVersion = () => {
  return localStorage.getItem(VIEWED_VERSION_KEY) || ''
}

// 标记最新版本为已查看
const markLatestVersionAsViewed = () => {
  const latestVersion = getLatestVersion()
  localStorage.setItem(VIEWED_VERSION_KEY, latestVersion)
}

// 检查是否有新版本未查看
const hasNewVersion = () => {
  const latestVersion = getLatestVersion()
  const viewedVersion = getViewedVersion()
  return latestVersion !== viewedVersion
}

// 自动检查并显示弹窗
const autoCheckAndShow = () => {
  if (hasNewVersion()) {
    visible.value = true
  }
}

// 组件挂载时自动检查
onMounted(() => {
  if (props.autoCheck) {
    // 延迟1秒再检查，避免页面加载时立即弹窗
    setTimeout(() => {
      autoCheckAndShow()
    }, 1000)
  }
})

// 暴露方法给父组件使用
defineExpose({
  hasNewVersion,
  autoCheckAndShow,
  getLatestVersion,
  getViewedVersion
})

// 获取版本图标
const getVersionIcon = (type) => {
  switch(type) {
    case 'major': return 'tabler:star-filled'
    case 'minor': return 'tabler:circle-plus'
    case 'patch': return 'tabler:tool'
    default: return 'tabler:circle'
  }
}

// 获取版本图标样式
const getVersionIconClass = (type) => {
  switch(type) {
    case 'major': return 'bg-gradient-to-br from-purple-500 to-pink-500 text-white'
    case 'minor': return 'bg-gradient-to-br from-blue-500 to-cyan-500 text-white'
    case 'patch': return 'bg-gradient-to-br from-green-500 to-emerald-500 text-white'
    default: return 'bg-gray-200 dark:bg-gray-700 text-gray-500'
  }
}

// 获取更新类型文本
const getUpdateTypeText = (type) => {
  switch(type) {
    case 'major': return '重大更新'
    case 'minor': return '功能优化'
    case 'patch': return 'Bug修复'
    default: return '更新'
  }
}

// 获取更新类型样式
const getUpdateTypeClass = (type) => {
  switch(type) {
    case 'major': return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
    case 'minor': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
    case 'patch': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
    default: return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
  }
}

</script>

<style scoped>
/* 自定义滚动条 */
.overflow-y-auto::-webkit-scrollbar {
  width: 6px;
}

.overflow-y-auto::-webkit-scrollbar-track {
  background: transparent;
}

.overflow-y-auto::-webkit-scrollbar-thumb {
  background-color: rgba(156, 163, 175, 0.3);
  border-radius: 3px;
}

.dark .overflow-y-auto::-webkit-scrollbar-thumb {
  background-color: rgba(156, 163, 175, 0.5);
}

/* 模态框样式覆盖 */
:deep(.ant-modal-content) {
  @apply bg-white dark:bg-gray-900;
}

:deep(.ant-modal-header) {
  @apply bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800;
}

:deep(.ant-modal-title) {
  @apply text-gray-900 dark:text-gray-100;
}

:deep(.ant-modal-close) {
  @apply text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200;
}
</style>