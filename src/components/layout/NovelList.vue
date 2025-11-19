<template>
  <div class="novel-list-container" :class="indexStore.sidebarCompact ? 'px-2 py-2' : 'px-3 py-2'">
    <!-- List Header -->
    <div v-if="!indexStore.sidebarCompact" class="w-full mx-1 pl-1 mb-1 h-8 flex items-center overflow-hidden">
      <span class="text-xs font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap flex-shrink-0">我的作品</span>
    </div>
      
    <!-- Loading State -->
    <div v-if="loading" :class="indexStore.sidebarCompact ? 'px-2' : 'px-4'" class="text-gray-400 text-sm h-10 flex items-center overflow-hidden">
      <span class="whitespace-nowrap flex-shrink-0">{{ indexStore.sidebarCompact ? '...' : '加载中...' }}</span>
    </div>
    <!-- Empty State -->
    <div v-else-if="novels.length === 0" :class="indexStore.sidebarCompact ? 'px-2' : 'px-4'" class="text-gray-400 text-sm h-10 flex items-center overflow-hidden">
      <span class="whitespace-nowrap flex-shrink-0">{{ indexStore.sidebarCompact ? '无' : '暂无作品' }}</span>
    </div>
    <!-- Novel List -->
    <div v-else class="space-y-0.5 px-1">
      <div v-for="novel in novels" 
           :key="novel.novelId"
           @click="$router.push(`/novel/write/${novel.novelId}`)"
           class="mx-1 rounded-lg hover:bg-[#F0F0EF] dark:hover:bg-gray-800 cursor-pointer transition-colors group overflow-hidden"
           :class="indexStore.sidebarCompact ? 'px-2 flex justify-center h-9' : 'px-3 py-1.5 min-h-[48px]'"
           :title="indexStore.sidebarCompact ? novel.title : ''">
        
        <!-- 紧凑模式：只显示图标 -->
        <div v-if="indexStore.sidebarCompact" class="flex items-center justify-center h-9">
          <Icon icon="tabler:notebook" class="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
        </div>
        
        <!-- 正常模式：显示完整信息 -->
        <div v-else class="flex items-start justify-between">
          <div class="flex-1 min-w-0 flex gap-1.5">
            <div class="flex-shrink-0 flex items-center pt-0.5">
              <Icon icon="tabler:notebook" class="w-5 h-5 text-gray-400 dark:text-gray-500" />
            </div>
            <div class="min-w-0 w-full">
              <h3 class="text-xs text-gray-500 dark:text-gray-400 truncate font-medium whitespace-nowrap">{{ novel.title }}</h3>
              <div class="flex justify-between items-center w-full text-[11px]">
                <span class="text-gray-400 dark:text-gray-300 truncate flex-shrink">{{ novel.description || '暂无描述' }}</span>
                <span class="text-gray-400 dark:text-gray-400 whitespace-nowrap ml-4 flex-shrink-0">{{ formatDate(novel.createTime) }}</span>
              </div>
            </div>
          </div>
          
          <!-- Dropdown Menu -->
          <a-dropdown :trigger="['click']" placement="bottomRight">
            <button @click.stop class="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
              <Icon icon="tabler:dots-vertical" class="w-4 h-4" />
            </button>
            <template #overlay>
              <a-menu>
                <a-menu-item key="edit" @click.stop="$router.push(`/novel/save/${novel.novelId}`)">
                  <div class="flex items-center">
                    <Icon icon="tabler:edit" class="mr-1.5" />
                    <span>编辑信息</span>
                  </div>
                </a-menu-item>
                <a-menu-item key="preview" @click.stop="handlePreview(novel)">
                  <div class="flex items-center">
                    <Icon icon="tabler:eye" class="mr-1.5" />
                    <span>生成预览链接</span>
                  </div>
                </a-menu-item>
                <a-menu-item key="closePreview" @click.stop="handleClosePreview(novel)">
                  <div class="flex items-center">
                    <Icon icon="tabler:eye-off" class="mr-1.5" />
                    <span>关闭预览</span>
                  </div>
                </a-menu-item>
                <a-menu-item key="export" @click.stop="handleExport(novel)">
                  <div class="flex items-center">
                    <Icon icon="tabler:download" class="mr-1.5" />
                    <span>导出小说</span>
                  </div>
                </a-menu-item>
                <a-menu-item key="delete" @click.stop="handleDelete(novel)">
                  <div class="flex items-center">
                    <Icon icon="tabler:trash" class="mr-1.5" />
                    <span>删除作品</span>
                  </div>
                </a-menu-item>
              </a-menu>
            </template>
          </a-dropdown>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useNovelStore } from '@/stores/novelStore'
import { Modal, message } from 'ant-design-vue' 
import { Icon } from "@iconify/vue"
import { novelAPI } from '@/api/novel' // 仍用于删除、导出等
// Remove Antd Collapse imports if they were explicit
import { Dropdown as ADropdown, Menu as AMenu, MenuItem as AMenuItem } from 'ant-design-vue'; 
import { novelPreviewAPI } from '@/api/novel-preview.js'
import { useIndexStore } from '@/stores/index'

const novelStore = useNovelStore()
const novels = computed(() => novelStore.novels)
const loading = computed(() => novelStore.loading)
const indexStore = useIndexStore()

// 格式化日期
const formatDate = (timestamp) => {
  if (!timestamp) return ''
  return new Date(timestamp).toLocaleDateString()
}

// 获取小说列表
const fetchNovels = async () => {
  try {
    await novelStore.fetchNovels()
  } catch (error) {
    console.error('获取小说列表失败:', error)
    message.error('获取小说列表失败')
  }
}

// 处理删除
const handleDelete = (novel) => { // No need for async here unless await Modal.confirm
  Modal.confirm({
    title: '提示',
    content: '确定要删除这部作品吗？',
    okText: '确定',
    cancelText: '取消',
    // type: 'warning', // Antd Modal confirm doesn't have type prop like ElMessageBox
    // Instead, icon can be customized if needed, but default is usually fine
    async onOk() { // Make onOk async to await API call
      try {
    await novelAPI.delete({ novelId: novel.novelId })
        // ElMessage.success('删除成功')
        message.success('删除成功')
        fetchNovels() // Re-fetch list after successful deletion
      } catch (deleteError) {
        console.error('删除操作失败:', deleteError)
        // ElMessage.error('删除失败')
        message.error('删除失败')
    }
    },
    onCancel() {
      console.log('取消删除');
    },
  });
}

// 处理预览
const handlePreview = async (novel) => {
  let loadingMessage = null;
  
  try {
    loadingMessage = message.loading('正在生成预览链接...', 0)
    
    // 调用创建预览API
    const response = await novelPreviewAPI.create({ novelId: novel.novelId })
    
    // 检查响应是否成功
    if (!response || response.code !== 200 || !response.data) {
      message.destroy()
      message.error('生成预览链接失败，请稍后重试')
      return
    }
    
    // 获取预览链接信息
    const previewInfo = response.data
    
    // 检查预览链接是否有效
    if (!previewInfo.accessHash) {
      message.destroy()
      message.error('预览链接无效，请稍后重试')
      return
    }
    
    // 检查预览链接是否启用
    if (previewInfo.enabled !== 1) {
      // 如果未启用，尝试启用预览
      const updateResponse = await novelPreviewAPI.update({
        novelId: novel.novelId,
        enabled: 1
      })
      
      if (!updateResponse || updateResponse.code !== 200) {
        message.destroy()
        message.error('启用预览失败，请稍后重试')
        return
      }
    }
    
    // 构建预览URL
    const previewUrl = novelPreviewAPI.buildPreviewUrl(previewInfo.accessHash, 1)
    
    // 关闭加载提示
    message.destroy()
    
    // 在新窗口打开预览链接
    window.open(previewUrl, '_blank')
  } catch (error) {
    console.error('生成预览链接失败:', error)
    message.destroy()
    message.error('预览失败，请稍后重试')
  }
}

// 处理关闭预览
const handleClosePreview = async (novel) => {
  try {
    const loadingMessage = message.loading('正在关闭预览链接...', 0)
    
    // 调用更新API，设置enabled为0来关闭预览
    const response = await novelPreviewAPI.update({
      novelId: novel.novelId,
      enabled: 0
    })
    
    // 关闭加载提示
    message.destroy()
    
    if (response && response.code === 200) {
      message.success('预览已关闭')
    } else {
      message.error('关闭预览失败，请稍后重试')
    }
  } catch (error) {
    console.error('关闭预览失败:', error)
    message.destroy()
    message.error('关闭预览失败，请稍后重试')
  }
}

// 处理导出
const handleExport = async (novel) => {
  let loadingMessage = null;
  
  try {
    loadingMessage = message.loading('正在导出，请稍候...', 0)
    
    // 调用导出API
    const response = await novelAPI.export(novel.novelId)
    
    // 检查响应是否有效
    if (!response || !response.data) {
      console.error('导出返回的数据无效:', response)
      message.destroy()
      message.error('导出失败，服务器返回的数据无效')
      return
    }
    
    console.log('导出响应状态:', response.status)
    console.log('数据类型:', response.data.type)
    console.log('数据大小:', response.data.size, '字节')
    
    // 检查文件大小
    if (response.data.size === 0) {
      console.error('导出返回的文件为空')
      message.destroy()
      message.error('导出失败，生成的文件为空')
      return
    }
    
    // 创建Blob对象
    const blob = new Blob([response.data], { type: 'application/zip' })
    
    // 创建下载链接
    const downloadLink = document.createElement('a')
    
    // 获取文件名
    let filename = novel.title + '.zip'
    const contentDisposition = response.headers['content-disposition']
    if (contentDisposition) {
      console.log('Content-Disposition:', contentDisposition)
      const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/
      const matches = filenameRegex.exec(contentDisposition)
      if (matches != null && matches[1]) {
        filename = matches[1].replace(/['"]/g, '')
      }
    }
    
    // 设置下载链接
    const url = URL.createObjectURL(blob)
    downloadLink.href = url
    downloadLink.download = filename
    document.body.appendChild(downloadLink)
    
    // 触发下载
    downloadLink.click()
    
    // 清理
    setTimeout(() => {
      document.body.removeChild(downloadLink)
      URL.revokeObjectURL(url)
    }, 100)
    
    // 关闭加载提示并显示成功消息
    message.destroy()
    message.success('导出成功')
  } catch (error) {
    console.error('导出小说失败:', error)
    
    // 记录详细错误信息
    if (error.response) {
      console.error('错误响应:', {
        status: error.response.status,
        headers: error.response.headers,
        data: error.response.data
      })
    }
    
    message.destroy()
    message.error('导出失败，请稍后重试')
  }
}

// 暴露方法给父组件
defineExpose({
  fetchNovels,
  novels
})

onMounted(() => {
  fetchNovels()
})
</script> 

<style scoped>
/* Remove Collapse specific styles */
/* 
.novel-list-collapse :deep(.ant-collapse-content-box) {
  padding: 0 !important;
}
*/

/* Keep button style */
button {
  line-height: 1; /* Prevent extra spacing */
}
</style> 