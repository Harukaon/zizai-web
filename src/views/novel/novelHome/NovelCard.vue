<template>
  <div class="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 shadow-sm hover:shadow-md transition-all duration-300 hover:translate-y-[-2px] group">
    <!-- 标题和操作按钮 -->
    <div class="flex justify-between items-start mb-4">
      <div class="flex items-center mb-2 text-gray-900 dark:text-white transition-colors">
        <Icon icon="tabler:book-2" class="mr-2 text-xl text-gray-500 dark:text-gray-400" />
        <span class="text-sm font-medium">{{ novel.title }}</span>
      </div>
      
      <div class="relative">
        <a-dropdown placement="bottomRight" trigger="click">
          <button 
            class="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-400 dark:text-gray-500"
          >
            <Icon icon="tabler:dots-vertical" class="w-5 h-5" />
          </button>
          
          <template #overlay>
            <a-menu>
              <a-menu-item key="edit" @click="$router.push(`/novel/save/${novel.novelId}`)">
                <div class="flex items-center">
                  <Icon icon="tabler:edit" class="mr-1.5" />
                  <span>编辑信息</span>
                </div>
              </a-menu-item>
              <a-menu-item key="preview" @click="handlePreview">
                <div class="flex items-center">
                  <Icon icon="tabler:eye" class="mr-1.5" />
                  <span>生成预览链接</span>
                </div>
              </a-menu-item>
              <a-menu-item key="closePreview" @click="handleClosePreview">
                <div class="flex items-center">
                  <Icon icon="tabler:eye-off" class="mr-1.5" />
                  <span>关闭预览</span>
                </div>
              </a-menu-item>
              <a-menu-item key="export" @click="handleExport">
                <div class="flex items-center">
                  <Icon icon="tabler:download" class="mr-1.5" />
                  <span>导出小说</span>
                </div>
              </a-menu-item>
              <a-menu-item key="delete" @click="handleDelete">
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

    <!-- 标签和字数 -->
    <div class="flex items-center gap-3 mb-4">
      <div class="flex items-center text-gray-400 dark:text-gray-500 group-hover:text-green-500 dark:group-hover:text-green-400 transition-colors">
        <Icon icon="tabler:bookmark" class="mr-1 text-base" />
        <span class="text-xs">{{ getTypeName(novel.type) }}</span>
      </div>
      <div class="flex items-center text-gray-400 dark:text-gray-500 group-hover:text-purple-500 dark:group-hover:text-purple-400 transition-colors">
        <Icon icon="tabler:writing" class="mr-1 text-base" />
        <span class="text-xs">{{ novel.wordCount || 0 }}字</span>
      </div>
    </div>

    <!-- 小说简介 -->
    <el-popover
      placement="bottom"
      :width="320"
      trigger="hover"
      :show-after="500"
      :disabled="!novel.description || novel.description.length <= 100"
      popper-class="custom-popover"
    >
      <template #reference>
        <p class="text-sm text-gray-600 dark:text-gray-400 line-clamp-3 mb-4 min-h-[4.5em] cursor-help">
          {{ novel.description || '暂无简介' }}
        </p>
      </template>
      <div class="max-w-none">
        {{ novel.description }}
      </div>
    </el-popover>

    <!-- 底部信息 -->
    <div class="flex items-center justify-between mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
      <div class="flex items-center text-gray-400 dark:text-gray-500">
        <Icon icon="tabler:calendar" class="mr-1.5 text-base" />
        <span class="text-xs">{{ formatTime(novel.createTime) }}</span>
      </div>
      
      <button
        @click="$router.push(`/novel/write/${novel.novelId}`)"
        class="px-3 py-1.5 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200
               hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg text-sm"
      >
        继续创作
      </button>
    </div>
  </div>

  <!-- 自定义确认弹窗 -->
  <Teleport to="body">
    <div v-if="showConfirmDialog" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
      <div class="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-sm mx-4 w-full border border-gray-200 dark:border-gray-700 shadow-xl transition-all transform scale-100 animate-fadeIn">
        <div class="flex items-center mb-4 text-yellow-500 dark:text-yellow-400">
          <Icon icon="tabler:alert-triangle" class="text-2xl mr-3" />
          <h3 class="text-lg font-medium text-gray-900 dark:text-white">确认删除</h3>
        </div>
        
        <p class="text-gray-600 dark:text-gray-300 mb-6">
          确定要删除"{{ novel.title }}"吗？此操作无法撤销。
        </p>
        
        <div class="flex justify-end gap-3">
          <button 
            @click="showConfirmDialog = false" 
            class="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            取消
          </button>
          <button 
            @click="confirmDelete" 
            class="px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors"
          >
            删除
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref } from 'vue'
import { message, Dropdown, Menu } from 'ant-design-vue'
import { ElPopover } from 'element-plus'
import 'element-plus/es/components/popover/style/css'
import { novelAPI } from '@/api/novel.js'
import { novelPreviewAPI } from '@/api/novel-preview.js'
import { Icon } from "@iconify/vue"
import { useNovelStore } from '@/stores/novelStore'

const props = defineProps({
  novel: {
    type: Object,
    required: true
  },
  novelTypes: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['deleted', 'edit'])
const novelStore = useNovelStore()

// 确认删除对话框状态
const showConfirmDialog = ref(false)

// 获取小说类型名称
const getTypeName = (type) => {
  if (!props.novelTypes || props.novelTypes.length === 0) {
    // 如果类型列表未加载，使用默认值作为后备
    const defaultTypes = { 1: '言情', 2: '玄幻', 3: '都市', 4: '科幻', 5: '剧本' }
    return defaultTypes[type] || '未分类'
  }
  
  const typeItem = props.novelTypes.find(item => item.type === type)
  return typeItem ? typeItem.name : '未分类'
}

// 格式化时间戳
const formatTime = (timestamp) => {
  if (!timestamp) return '未知日期'
  const date = new Date(timestamp)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// 处理删除
const handleDelete = () => {
  showConfirmDialog.value = true
}

// 确认删除后的处理
const confirmDelete = async () => {
  try {
    await novelAPI.delete({ novelId: props.novel.novelId })
    showConfirmDialog.value = false
    message.success('删除成功')
    
    // 通知父组件触发列表刷新，列表刷新会自动更新总数
    emit('deleted')
  } catch (error) {
    message.error('删除失败')
  }
}

// 处理预览
const handlePreview = async () => {
  let loadingMessage = null;
  
  try {
    loadingMessage = message.loading('正在生成预览链接...', 0)
    
    // 调用创建预览API
    const response = await novelPreviewAPI.create({ novelId: props.novel.novelId })
    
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
        novelId: props.novel.novelId,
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
const handleClosePreview = async () => {
  try {
    const loadingMessage = message.loading('正在关闭预览链接...', 0)
    
    // 调用更新API，设置enabled为0来关闭预览
    const response = await novelPreviewAPI.update({
      novelId: props.novel.novelId,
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
const handleExport = async () => {
  let loadingMessage = null;
  
  try {
    loadingMessage = message.loading('正在导出，请稍候...', 0)
    
    // 调用导出API
    const response = await novelAPI.export(props.novel.novelId)
    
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
    let filename = props.novel.title + '.zip'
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
</script>

<style scoped>
.animate-fadeIn {
  animation: fadeIn 0.2s ease-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

/* 自定义 Popover 样式 */
:deep(.custom-popover) {
  max-width: 320px !important;
}

:deep(.custom-popover .el-popover__content) {
  word-wrap: break-word;
  white-space: pre-wrap;
  line-height: 1.5;
  padding: 12px;
}
</style>
