<template>
  <div class="dark:bg-gray-900 ">
  <div class="p-4 md:p-6 max-w-6xl mx-auto bg-white dark:bg-gray-900 min-h-screen">
    <!-- 标题区域 -->
    <div class="mb-6 flex flex-col md:flex-row md:items-center md:justify-between">
      <div>
        <h1 class="text-2xl font-semibold text-gray-900 dark:text-gray-100">收件箱</h1>
        <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">管理您的系统通知和消息</p>
      </div>
      
      <!-- 创建工单按钮 -->
      <!-- <button @click="showWorkOrderForm = true" 
              class="mt-4 md:mt-0 px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 
                     text-white rounded-lg flex items-center gap-2 text-sm font-medium transition-colors">
        <Icon icon="tabler:send" class="w-4 h-4" />
        创建工单
      </button> -->
    </div>

    <!-- 工具栏 -->
    <div class="mb-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
      <!-- 标记和删除按钮 -->
      <div class="flex items-center space-x-2">
        <button @click="handleMarkAllAsRead" 
                class="px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 rounded-md border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors"
                :disabled="loadingMarkAll"
                :class="{'opacity-50 cursor-not-allowed': loadingMarkAll}">
          <Icon v-if="loadingMarkAll" icon="tabler:loader-2" class="w-4 h-4 mr-1 animate-spin" />
          全部标记为已读
        </button>
        <!-- 删除已读按钮 -->
        <button @click="handleDeleteReadNotifications" 
                class="px-3 py-1.5 text-sm font-medium text-red-600 dark:text-red-400 bg-white dark:bg-gray-800 rounded-md border border-gray-200 dark:border-gray-700 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                :disabled="loadingDeleteRead"
                :class="{'opacity-50 cursor-not-allowed': loadingDeleteRead}">
           <Icon v-if="loadingDeleteRead" icon="tabler:loader-2" class="w-4 h-4 mr-1 animate-spin" />
          删除已读
        </button>
      </div>
      
      <div class="flex items-center gap-2">
        <!-- 搜索框 -->
        <div class="relative">
          <input type="text" v-model="searchQuery" placeholder="搜索消息..." 
                 class="pl-9 pr-4 py-1.5 w-full md:w-64 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 transition-all text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500">
          <Icon icon="tabler:search" class="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500"/>
        </div>
        
        <!-- 刷新按钮 -->
        <button @click="fetchNotifications()" 
                class="p-1.5 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 bg-white dark:bg-gray-800 rounded-md border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors"
                :disabled="loading"
                :class="{'opacity-50 cursor-not-allowed': loading}">
          <Icon :icon="loading ? 'tabler:loader-2' : 'tabler:refresh'" class="w-5 h-5" :class="{'animate-spin': loading}" />
        </button>
      </div>
    </div>

    <!-- 消息列表 -->
    <div class="space-y-3">
      <div v-if="loading && notifications.length === 0" class="text-center py-12 text-gray-500 dark:text-gray-400">
        加载中...
      </div>
      <div v-else v-for="(notification) in filteredNotifications" :key="notification.notificationId" 
           @click="openNotification(notification)"
           class="group p-4 bg-white dark:bg-gray-800 rounded-lg border shadow-sm hover:shadow-md
                  border-gray-200 dark:border-gray-700 
                  
                  transition-all duration-200 cursor-pointer
                  relative overflow-hidden">
        <!-- 优先级指示器 -->
        <div v-if="notification.priority > 0" 
             class="absolute top-0 left-0 bottom-0 w-1"
             :class="notification.priority === 2 ? 'bg-red-500' : 'bg-yellow-400'"></div>
             
        <!-- 删除按钮 -->
        <button @click.stop="handleDeleteNotification(notification)" 
                :disabled="loadingDeleteId === notification.notificationId"
                class="absolute top-2 right-2 p-1 rounded-full text-gray-400 dark:text-gray-500 
                       opacity-0 group-hover:opacity-100 
                       hover:text-red-500 dark:hover:text-red-400 
                       hover:bg-gray-100 dark:hover:bg-gray-700 
                       transition-all z-10">
           <Icon v-if="loadingDeleteId === notification.notificationId" icon="tabler:loader-2" class="w-4 h-4 animate-spin" />
           <Icon v-else icon="tabler:trash" class="w-4 h-4" />
        </button>
        
        <div class="flex items-start" :class="{'pl-2': notification.priority > 0}">
          <!-- 未读标记 (修改为黑色点) -->
          <div v-if="!notification.isRead" class="flex-shrink-0 w-2 h-2 mt-1.5 rounded-full bg-gray-900 dark:bg-gray-300 mr-3"></div>
          <div v-else class="flex-shrink-0 w-2 h-2 mt-1.5 mr-3"></div>
          
          <!-- 图标 -->
          <div class="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center mr-3"
               :class="getNotificationTypeClass(notification.notificationType)">
            <Icon :icon="getNotificationTypeIcon(notification.notificationType)" class="w-5 h-5" 
                  :class="getNotificationTypeIconClass(notification.notificationType)" />
          </div>
          
          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between">
              <h3 class="text-sm font-medium text-gray-900 dark:text-gray-100">{{ notification.title }}</h3>
              <div class="flex flex-col items-end ml-2">
                <span class="text-xs text-gray-500 dark:text-gray-400">{{ formatTime(notification.createTime) }}</span>
                <span v-if="notification.notificationType === 'workOrder'" 
                      class="mt-1 text-xs px-1.5 py-0.5 rounded-full"
                      :class="getStatusClass(notification.status)">
                  {{ getStatusText(notification.status) }}
                </span>
              </div>
            </div>
            <p class="mt-1 text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
              {{ notification.content }}
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-if="!loading && filteredNotifications.length === 0" class="mt-8 text-center py-12">
      <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 mb-4">
        <Icon icon="tabler:inbox" class="w-8 h-8 text-gray-400" />
      </div>
      <h3 class="text-sm font-medium text-gray-900 dark:text-gray-100">暂无消息</h3>
      <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">当有新消息时会显示在这里</p>
    </div>
    
    <!-- 30天删除提示 -->
    <div v-if="notifications.length > 0" class="mt-6 text-center text-xs text-gray-400 dark:text-gray-500">
      提示：消息记录仅保留最近30天。
    </div>

    <!-- 通知详情弹窗 -->
    <Teleport to="body">
      <div v-if="selectedNotification" class="fixed inset-0 z-50 flex items-center justify-center p-4">
        <!-- 背景遮罩 -->
        <div class="absolute inset-0 bg-black/50 dark:bg-black/70 backdrop-blur-sm" @click="selectedNotification = null"></div>
        
        <!-- 弹窗内容 -->
        <div class="relative bg-white dark:bg-gray-800 w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden transform transition-all">
          <!-- 关闭按钮 -->
          <button @click="selectedNotification = null" class="absolute top-4 right-4 p-1 rounded-full text-gray-400 hover:text-gray-600 dark:text-gray-300 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors z-10">
            <Icon icon="tabler:x" class="w-5 h-5" />
          </button>
          
          <div class="p-6">
            <div class="flex items-center mb-4">
              <div class="w-10 h-10 rounded-full flex items-center justify-center mr-3"
                   :class="getNotificationTypeClass(selectedNotification.notificationType)">
                <Icon :icon="getNotificationTypeIcon(selectedNotification.notificationType)" class="w-5 h-5" 
                      :class="getNotificationTypeIconClass(selectedNotification.notificationType)" />
              </div>
              <h2 class="text-xl font-medium text-gray-900 dark:text-gray-100">{{ selectedNotification.title }}</h2>
            </div>
            
            <div class="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-4">
              <span>{{ formatTime(selectedNotification.createTime) }}</span>
              <span class="mx-2">•</span>
              <span>{{ getNotificationTypeName(selectedNotification.notificationType) }}</span>
              <span v-if="selectedNotification.priority > 0" class="mx-2">•</span>
              <span v-if="selectedNotification.priority === 1" class="text-yellow-500">重要</span>
              <span v-if="selectedNotification.priority === 2" class="text-red-500">紧急</span>
            </div>
            
            <div class="mt-4 p-4  dark:bg-gray-750 rounded-lg text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
              {{ selectedNotification.content }}
            </div>
            
            <!-- 回复区域 (仅针对工单) -->
            <div v-if="selectedNotification.notificationType === 'workOrder'" class="mt-6">
              <h3 class="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">回复工单</h3>
              <textarea v-model="replyContent" rows="3" 
                        class="w-full p-3 text-sm bg-white dark:bg-gray-750 border border-gray-200 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
                        placeholder="请输入回复内容..."></textarea>
              <div class="flex justify-end mt-3">
                <button @click="sendReply"
                        class="px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 
                               text-white rounded-lg text-sm font-medium transition-colors"
                               :disabled="!replyContent.trim()"
                               :class="{'opacity-50 cursor-not-allowed': !replyContent.trim()}">
                  发送回复
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

  </div>
</div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Icon } from "@iconify/vue"
import { message, Modal } from 'ant-design-vue'
import { useAuthStore } from '@/stores/authStore'
import { notificationAPI } from '@/api/notification'
import { useNotificationStore } from '@/stores/notificationStore'

const auth = useAuthStore()
const notificationStore = useNotificationStore()

// 状态数据
const loading = ref(false)
const searchQuery = ref('')
const currentPage = ref(1)
const selectedNotification = ref(null)
const showWorkOrderForm = ref(false)
const replyContent = ref('')
const loadingMarkAll = ref(false)
const loadingDeleteRead = ref(false)
const loadingDeleteId = ref(null)

// 工单表单数据
const workOrder = ref({
  title: '',
  content: '',
  type: 'account',
  priority: '0'
})

// 通知数据
const notifications = ref([])

// 过滤和排序通知列表
const filteredNotifications = computed(() => {
  let filtered = [...notifications.value]
  
  // 搜索过滤
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(item => 
      item.title.toLowerCase().includes(query) || 
      item.content.toLowerCase().includes(query)
    )
  }
  
  // 排序逻辑
  filtered.sort((a, b) => {
    // 1. 未读优先
    if (a.isRead !== b.isRead) {
      return a.isRead ? 1 : -1
    }
    // 2. 优先级高优先
    if (a.priority !== b.priority) {
      return b.priority - a.priority
    }
    // 3. 时间新优先
    return new Date(b.createTime) - new Date(a.createTime)
  })
  
  return filtered
})

// 获取通知类型名称
const getNotificationTypeName = (type) => {
  const types = {
    'system': '系统通知',
    'payment': '支付通知',
    'reminder': '提醒通知',
    'workOrder': '工单'
  }
  return types[type] || '未知类型'
}

// 获取通知类型图标
const getNotificationTypeIcon = (type) => {
  const icons = {
    'system': 'tabler:bell',
    'payment': 'tabler:currency-yuan',
    'reminder': 'tabler:clock',
    'workOrder': 'tabler:ticket'
  }
  return icons[type] || 'tabler:message'
}

// 获取通知类型CSS类
const getNotificationTypeClass = (type) => {
  return 'bg-gray-100 dark:bg-gray-700'
}

// 获取通知类型图标CSS类
const getNotificationTypeIconClass = (type) => {
  return 'text-gray-500 dark:text-gray-400'
}

// 获取工单状态文本
const getStatusText = (status) => {
  const statuses = {
    'pending': '待处理',
    'processing': '处理中',
    'replied': '已回复',
    'closed': '已关闭'
  }
  return statuses[status] || '未知状态'
}

// 获取工单状态CSS类
const getStatusClass = (status) => {
  const classes = {
    'pending': 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400',
    'processing': 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400',
    'replied': 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400',
    'closed': 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
  }
  return classes[status] || 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
}

// 格式化时间
const formatTime = (timeString) => {
  if (!timeString) return ''
  
  const date = new Date(timeString)
  const now = new Date()
  const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24))
  
  if (diffDays === 0) {
    // 今天，显示时:分
    return `今天 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
  } else if (diffDays === 1) {
    // 昨天
    return '昨天'
  } else if (diffDays < 7) {
    // 一周内，显示周几
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    return weekdays[date.getDay()]
  } else {
    // 一周以上，显示年-月-日
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`
  }
}

// 打开通知详情
const openNotification = async (notification) => {
  selectedNotification.value = notification
  if (!notification.isRead) {
    try {
      const res = await notificationAPI.markAsRead(notification.notificationId)
      if (res.code === 200 && res.data === true) {
        notification.isRead = true
        notificationStore.decrementUnreadCount()
      } else {
        message.error(res.msg || '标记已读失败')
      }
    } catch (error) {
      console.error('标记已读异常:', error)
      message.error('标记已读时发生错误')
    }
  }
}

// 获取通知列表
const fetchNotifications = async () => {
  loading.value = true
  notifications.value = []
  try {
    const params = {}
    const res = await notificationAPI.getList(params)
    if (res.code === 200) {
      notifications.value = res.data || []
    } else {
      message.error(res.msg || '获取通知列表失败')
    }
  } catch (error) {
    console.error('获取通知列表异常:', error)
    message.error('获取通知列表时发生错误')
  } finally {
    loading.value = false
  }
}

// 标记所有通知为已读
const handleMarkAllAsRead = async () => {
  if (loadingMarkAll.value) return
  loadingMarkAll.value = true
  try {
    const res = await notificationAPI.markAllAsRead()
    if (res.code === 200 && res.data === true) {
      message.success('所有通知已标记为已读')
      notifications.value.forEach(n => { n.isRead = true })
      notificationStore.clearUnreadCount()
    } else {
      message.error(res.msg || '标记全部已读失败')
    }
  } catch (error) {
    console.error('标记全部已读异常:', error)
    message.error('标记全部已读时发生错误')
  } finally {
    loadingMarkAll.value = false
  }
}

// 删除单个通知
const handleDeleteNotification = async (notification) => {
  if (loadingDeleteId.value) return
  try {
    await new Promise((resolve, reject) => {
      Modal.confirm({
        title: '删除确认',
        content: `确定要删除通知 "${notification.title}" 吗？此操作不可撤销。`,
        okText: '确定删除',
        okType: 'danger',
        cancelText: '取消',
        onOk() {
          resolve(true)
        },
        onCancel() {
          reject('cancel')
        },
      });
    });
    
    loadingDeleteId.value = notification.notificationId
    const res = await notificationAPI.deleteNotification(notification.notificationId)
    
    if (res.code === 200 && res.data === true) {
      message.success('通知删除成功')
      const index = notifications.value.findIndex(n => n.notificationId === notification.notificationId)
      if (index !== -1) {
        notifications.value.splice(index, 1)
      }
      if (!notification.isRead) {
        notificationStore.decrementUnreadCount()
      }
    } else {
      message.error(res.msg || '删除通知失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除通知异常:', error)
      message.error('删除通知时发生错误')
    }
  } finally {
    loadingDeleteId.value = null
  }
}

// 批量删除已读通知
const handleDeleteReadNotifications = async () => {
  if (loadingDeleteRead.value) return
  const readNotifications = notifications.value.filter(n => n.isRead)
  if (readNotifications.length === 0) {
    message.info('没有已读通知可删除')
    return
  }
  try {
    await new Promise((resolve, reject) => {
      Modal.confirm({
        title: '删除确认',
        content: `确定要删除 ${readNotifications.length} 条已读通知吗？此操作不可撤销。`,
        okText: '确定删除',
        okType: 'danger',
        cancelText: '取消',
        onOk() {
          resolve(true)
        },
        onCancel() {
          reject('cancel')
        },
      });
    });
    
    loadingDeleteRead.value = true
    const deletePromises = readNotifications.map(n => notificationAPI.deleteNotification(n.notificationId))
    const results = await Promise.allSettled(deletePromises)
    
    let successCount = 0
    let failCount = 0
    const deletedIds = new Set()
    
    results.forEach((result, index) => {
      if (result.status === 'fulfilled' && result.value.code === 200 && result.value.data === true) {
        successCount++
        deletedIds.add(readNotifications[index].notificationId)
      } else {
        failCount++
        console.error(`删除通知 ${readNotifications[index].notificationId} 失败:`, result.reason || result.value?.msg)
      }
    })
    
    notifications.value = notifications.value.filter(n => !deletedIds.has(n.notificationId))
    
    if (successCount > 0 && failCount === 0) {
      message.success(`成功删除 ${successCount} 条已读通知`)
    } else if (successCount > 0 && failCount > 0) {
      message.warning(`成功删除 ${successCount} 条，${failCount} 条删除失败，请稍后重试或联系管理员`)
    } else if (successCount === 0 && failCount > 0) {
      message.error(`删除失败，请稍后重试或联系管理员`)
    }
    
  } catch (error) {
    if (error !== 'cancel') {
      console.error('批量删除已读通知异常:', error)
      message.error('批量删除已读通知时发生错误')
    }
  } finally {
    loadingDeleteRead.value = false
  }
}

// 创建工单
const createWorkOrder = () => {
  if (!workOrder.value.title.trim()) {
    message.warning('请输入工单标题')
    return
  }
  if (!workOrder.value.content.trim()) {
    message.warning('请输入问题描述')
    return
  }
  const newWorkOrder = {
    id: Date.now(),
    notificationType: 'workOrder',
    title: workOrder.value.title,
    content: workOrder.value.content,
    senderId: auth.userInfo?.id || 123, 
    receiverId: -1, 
    isRead: false,
    priority: parseInt(workOrder.value.priority, 10),
    status: 'pending',
    createTime: new Date().toISOString(),
    updateTime: new Date().toISOString()
  }
  notifications.value.unshift(newWorkOrder)
  workOrder.value = { title: '', content: '', type: 'account', priority: '0' }
  showWorkOrderForm.value = false
  message.success('工单已提交，请等待处理')
}

// 发送工单回复
const sendReply = () => {
  if (!replyContent.value.trim()) {
    message.warning('请输入回复内容')
    return
  }
  message.success('回复已发送')
  replyContent.value = ''
  selectedNotification.value = null
}

// 组件挂载时获取数据
onMounted(() => {
  fetchNotifications()
})
</script>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* 自定义滚动条 */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background-color: rgba(156, 163, 175, 0.5);
  border-radius: 3px;
}

/* 弹窗动画 */
.fixed {
  animation: fadeIn 0.15s ease-out;
}

.fixed .bg-white, .fixed .bg-gray-850 {
  animation: slideUp 0.2s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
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