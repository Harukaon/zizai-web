<template>
  <div class="w-full my-2">
    <!-- 工具消息卡片 - 默认折叠状态 -->
    <div class="tool-message border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
      <!-- 工具头部信息 - 始终显示 -->
      <div 
        class="tool-header flex items-center justify-between px-3 py-2 bg-white dark:bg-gray-800 cursor-pointer"
        @click="handleHeaderClick"
      >
        <div class="flex items-center">
          <!-- 工具图标 - 移除特殊背景色 -->
          <div class="mr-2 p-1 flex items-center justify-center">
            <Icon :icon="toolIcon" :width="iconWidth" :height="iconHeight" class="text-gray-600 dark:text-gray-400" />
          </div>
          
          <!-- 工具名称 -->
          <div class="text-sm font-medium text-gray-800 dark:text-gray-100">
            {{ displayChineseName }}
          </div>
          <!-- 章节信息展示 -->
          <div v-if="canJumpToChapter" class="ml-2 text-xs text-gray-500 dark:text-gray-400 truncate max-w-[200px]">
            {{ displayChapterTitle || `章节ID: ${targetChapterId}` }}
          </div>
          
          <!-- 内容指示 -->
          <div v-if="hasContent && !canJumpToChapter" class="ml-2 text-xs text-gray-400 dark:text-gray-500">
            <!-- 点击查看详情 -->
          </div>
        </div>
        
        <!-- 右侧状态与展开按钮 -->
        <div class="flex items-center">
          <!-- 执行时间 -->
          <div v-if="executionTime" class="text-xs text-gray-500 dark:text-gray-400 mr-2">
            {{ executionTime }}ms
          </div>
          
          <!-- 状态指示点 -->
          <div class="flex items-center mr-2">
            <!-- 执行中显示旋转图标 -->
            <Icon v-if="isRunning" icon="tabler:loader-2" class="animate-spin text-blue-500" :width="14" :height="14" />
            <!-- 非执行中显示状态圆点 -->
            <span v-else class="w-2 h-2 rounded-full" :class="statusDotClass"></span>
          </div>
          
          <!-- 展开/收起按钮 -->
        
        </div>
      </div>
      
    
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useSlots, onMounted, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Icon } from "@iconify/vue"
import { getToolConfig } from './toolConfig.js'
import { useEditorStore } from '@/stores/editorStore'

const props = defineProps({
  toolName: {
    type: String,
    default: ''
  },
  toolCallId: {
    type: String,
    default: ''
  },
  toolType: {
    type: String,
    default: 'default' // 'default', 'search', 'generator', 'analyzer', etc.
  },
  content: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    default: 'completed' // 'completed', 'failed', 'running', 'pending', 'executing'
  },
  executionTime: {
    type: [Number, String],
    default: null
  },
  arguments: {
    type: [Object, String],
    default: null
  }
})

// 头部点击：展开/收起内容
const handleHeaderClick = () => {
  // 如果有内容，则切换展开状态
  if (hasContent.value) {
    contentExpanded.value = !contentExpanded.value
    // 展开后检查内容长度
    if (contentExpanded.value) {
      nextTick(() => {
        checkContentLength()
      })
    }
  }
}

// 切换内容展开状态
const toggleContentExpanded = () => {
  contentExpanded.value = !contentExpanded.value
}

// 长内容展开状态
const longContentExpanded = ref(false)

// 切换长内容展开状态
const toggleLongContent = () => {
  longContentExpanded.value = !longContentExpanded.value
}

// 内容相关功能
const contentExpanded = ref(false)
const contentRef = ref(null)
const contentTooLong = ref(false)
const MAX_CONTENT_HEIGHT = 300 // 最大显示高度（像素）

const checkContentLength = async () => {
  await nextTick()
  if (contentRef.value && contentRef.value.scrollHeight > MAX_CONTENT_HEIGHT) {
    contentTooLong.value = true
  } else {
    contentTooLong.value = false
  }
}

onMounted(() => {
  checkContentLength()
})

// 使用外部工具配置

// 获取当前工具配置
const currentToolConfig = computed(() => {
  return getToolConfig(props.toolName || 'default');
});

// 工具图标
const toolIcon = computed(() => {
  return currentToolConfig.value.icon;
});

// 图标大小控制
const iconWidth = computed(() => {
  // 为token:lai图标使用更大尺寸
  return toolIcon.value === 'token:lai' ? 20 : 16
})

const iconHeight = computed(() => {
  // 为token:lai图标使用更大尺寸
  return toolIcon.value === 'token:lai' ? 20 : 16
})

// 显示的中文名称
const displayChineseName = computed(() => {
  // 使用 toolConfig.js 中的 displayName
  return currentToolConfig.value.displayName || '未知工具'
})

// 状态指示点样式
const statusDotClass = computed(() => {
  switch (props.status) {
    case 'completed':
      return 'bg-green-500'
    case 'failed':
      return 'bg-red-500'
    case 'running':
    case 'executing':
      return 'bg-blue-500'
    default:
      return 'bg-gray-400'
  }
})

// 是否执行中
const isRunning = computed(() => props.status === 'running' || props.status === 'executing')

// 内容相关的computed属性
const hasContent = computed(() => {
  return !!props.content || !!slots.default
})

// 判断是否为长内容（可能需要Markdown渲染）
const isLongContent = computed(() => {
  return props.content && props.content.length > 500
})

// 渲染Markdown内容（简单处理）
const renderedContent = computed(() => {
  if (!isLongContent.value) return ''
  
  // 简单的Markdown处理
  let content = props.content || ''
  
  // 处理代码块
  content = content.replace(/```([\s\S]*?)```/g, '<pre class="bg-gray-100 dark:bg-gray-800 p-2 rounded mt-2 mb-2 overflow-x-auto"><code>$1</code></pre>')
  
  // 处理行内代码
  content = content.replace(/`([^`]+)`/g, '<code class="bg-gray-100 dark:bg-gray-700 px-1 rounded text-sm">$1</code>')
  
  // 处理换行
  content = content.replace(/\n/g, '<br>')
  
  return content
})

const contentStyles = computed(() => {
  if (!contentTooLong.value || longContentExpanded.value) {
    return {}
  }
  return {
    maxHeight: `${MAX_CONTENT_HEIGHT}px`,
    overflow: 'hidden'
  }
})

// 插槽相关
const slots = useSlots()

// 格式化参数显示
const formattedArguments = computed(() => {
  if (!props.arguments) {
    return null;
  }
  
  try {
    // 如果arguments是对象，格式化显示
    if (typeof props.arguments === 'object') {
      return JSON.stringify(props.arguments, null, 2);
    }
    // 如果是字符串，尝试解析并格式化
    if (typeof props.arguments === 'string') {
      const parsed = JSON.parse(props.arguments);
      return JSON.stringify(parsed, null, 2);
    }
  } catch (e) {
    // 解析失败则直接返回字符串
    return String(props.arguments);
  }
  
  return String(props.arguments);
})

// 解析原始参数为对象，便于读取 novelId / chapterId
const parsedArgs = computed<any | null>(() => {
  const a: any = props.arguments as any
  if (!a) return null
  if (typeof a === 'object') return a
  try {
    return JSON.parse(String(a))
  } catch {
    return null
  }
})

// 从参数或内容中提取 novelId / chapterId
const novelIdFromArgs = computed<number | null>(() => {
  const a = parsedArgs.value
  if (!a) return null
  const v = a.novelId ?? a.novelID ?? a.novel_id
  return v != null ? Number(v) : null
})

const chapterIdFromArgs = computed<number | null>(() => {
  const a = parsedArgs.value
  if (!a) return null
  const v = a.chapterId ?? a.chapterID ?? a.chapter_id
  return v != null ? Number(v) : null
})

// 尝试从工具返回内容里解析章节/小说ID（用于创建章节等场景）
const chapterIdFromContent = computed<number | null>(() => {
  if (!props.content) return null
  // 支持“章节ID: 123456”或 "chapterId": 123 的文本
  const zh = /章节ID\s*[:：]\s*(\d+)/.exec(props.content as string)
  if (zh && zh[1]) return Number(zh[1])
  const jsonLike = /chapterId\s*[:=]\s*(\d+)/i.exec(props.content as string)
  if (jsonLike && jsonLike[1]) return Number(jsonLike[1])
  return null
})

const novelIdFromContent = computed<number | null>(() => {
  if (!props.content) return null
  const zh = /小说ID\s*[:：]\s*(\d+)/.exec(props.content as string)
  if (zh && zh[1]) return Number(zh[1])
  const jsonLike = /novelId\s*[:=]\s*(\d+)/i.exec(props.content as string)
  if (jsonLike && jsonLike[1]) return Number(jsonLike[1])
  return null
})

// 路由与编辑器中的小说ID兜底（阅读/修改类工具常不返回 novelId）
const routeNovelId = computed<number | null>(() => {
  const p: any = route.params || {}
  const v = p.novelId
  return v != null ? Number(v) : null
})
const storeNovelId = computed<number | null>(() => {
  const v: any = (editorStore as any)?.novelId
  return v != null ? Number(v) : null
})

const targetNovelId = computed<number | null>(() => {
  return (
    novelIdFromArgs.value ??
    novelIdFromContent.value ??
    routeNovelId.value ??
    storeNovelId.value ??
    null
  )
})
const targetChapterId = computed<number | null>(() => chapterIdFromArgs.value ?? chapterIdFromContent.value)

// 标题解析：优先从编辑器store中获取
const editorStore = useEditorStore()
const chapterTitleFromStore = computed<string | null>(() => {
  const list: any[] = (editorStore as any)?.chapters || []
  const id = targetChapterId.value
  if (!id) return null
  const found = list.find((c: any) => String(c.chapterId) === String(id))
  return found ? String(found.title || '') : null
})

const chapterTitleFromArgs = computed<string | null>(() => {
  const a = parsedArgs.value as any
  if (!a) return null
  const t = a.title || a.chapterTitle
  return t ? String(t) : null
})

const chapterTitleFromContent = computed<string | null>(() => {
  if (!props.content) return null
  const zh = /标题\s*[:：]\s*(.+)/.exec(props.content as string)
  if (zh && zh[1]) return zh[1].trim()
  const en = /title\s*[:=]\s*\"?([^\"\n]+)\"?/i.exec(props.content as string)
  if (en && en[1]) return en[1].trim()
  return null
})

const displayChapterTitle = computed<string | ''>(() => {
  return (chapterTitleFromStore.value || chapterTitleFromArgs.value || chapterTitleFromContent.value || '') as string
})

const canJumpToChapter = computed<boolean>(() => {
  // 获取章节列表工具不需要跳转逻辑
  if (props.toolName === 'get_chapter_list') {
    return false
  }
  return !!(targetNovelId.value && targetChapterId.value)
})

const jumpTooltip = computed(() => {
  const nId = targetNovelId.value
  const cId = targetChapterId.value
  const name = displayChapterTitle.value
  if (nId && cId) {
    return name ? `前往章节（${name}）` : `前往章节（ID: ${cId}）`
  }
  return '前往章节'
})

const router = useRouter()
const route = useRoute()

const goToChapter = () => {
  if (!canJumpToChapter.value) return
  const nId = targetNovelId.value!
  const cId = targetChapterId.value!
  try {
    // 写入本地，供写作页自动选中该章节
    localStorage.setItem(`selectedChapter_${nId}`, String(cId))
  } catch {}
  // 若已在写作页且是同一本小说，直接在本页切换；否则跳转
  const onWritePage = route.path.startsWith('/novel/write/') && String((route.params as any).novelId || '') === String(nId)
  if (onWritePage) {
    const found = ((editorStore as any)?.chapters || []).find((c: any) => String(c.chapterId) === String(cId))
    if (found) {
      (editorStore as any).selectChapter(found)
      return
    }
  }
  router.push(`/novel/write/${nId}`)
}
</script>

<style scoped>
.tool-message {
  transition: none;
}

.tool-header {
  min-height: 40px;
}

.tool-header:hover {
  background-color: rgba(0, 0, 0, 0.02);
}

.dark .tool-header:hover {
  background-color: rgba(255, 255, 255, 0.02);
}

.tool-content {
  position: relative;
}

.tool-content :deep(.markdown-body) {
  background-color: transparent;
  margin: 0;
  padding: 0;
}

.tool-content :deep(pre) {
  background-color: rgba(0, 0, 0, 0.04);
  border-radius: 0.375rem;
  margin-top: 0.5rem;
  margin-bottom: 0.5rem;
}

.dark .tool-content :deep(pre) {
  background-color: rgba(255, 255, 255, 0.05);
}

.empty-result {
  border: 1px dashed rgba(0, 0, 0, 0.1);
  border-radius: 0.375rem;
}

.dark .empty-result {
  border-color: rgba(255, 255, 255, 0.1);
}
</style> 