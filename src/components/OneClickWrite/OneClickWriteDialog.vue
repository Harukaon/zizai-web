<template>
  <a-modal
    v-model:open="visible"
    title="一键续写"
    width="900px"
    :destroyOnClose="true"
    @cancel="handleCancel"
    :style="{ maxHeight: '80vh' }"
    :bodyStyle="{ maxHeight: '60vh', overflowY: 'auto' }"
    :wrapClassName="'oneclick-write-modal'"
  >
    <!-- 设置模式 -->
    <div v-if="!focusMode" class="flex flex-col md:flex-row gap-4 md:gap-6 h-auto md:h-[480px]">
      <!-- 左侧：参考设置 -->
      <div class="w-full md:w-80 flex flex-col h-auto md:h-full">
        <div class="flex-[2] min-h-0 flex flex-col mb-2 md:mb-2">
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex-shrink-0">
            参考历史章节
          </label>
          <!-- 搜索框 -->
          <div class="relative mb-2 flex-shrink-0">
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Icon icon="mdi:magnify" class="w-4 h-4 text-gray-400 dark:text-gray-500" />
            </div>
            <input
              v-model="chapterSearch"
              type="text"
              placeholder="搜索章节..."
              class="w-full pl-10 pr-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-md 
                     bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 
                     placeholder-gray-500 dark:placeholder-gray-400
                     focus:outline-none
                     transition-colors duration-200"
            />
          </div>
          <!-- 章节选择数量提示 -->
          <div v-if="formData.historicalChapterIds.length >= 10" class="mb-2 p-2 text-xs bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400 rounded border border-orange-200 dark:border-orange-800">
            暂未对接索引记录，最大只支持10章历史文本
          </div>
          <div class="flex-1 min-h-0 h-48 md:h-auto overflow-y-auto border border-gray-200 dark:border-gray-600 rounded p-2 space-y-1">
            <div 
              v-for="chapter in filteredChapters" 
              :key="chapter.chapterId"
              @click="toggleChapter(chapter.chapterId)"
              :class="[
                'p-2 text-sm rounded transition-colors',
                formData.historicalChapterIds.includes(chapter.chapterId) 
                  ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-600 cursor-pointer' 
                  : formData.historicalChapterIds.length >= 10 && !formData.historicalChapterIds.includes(chapter.chapterId)
                    ? 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 cursor-not-allowed'
                    : 'bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer'
              ]"
            >
              {{ chapter.title || `第${chapter.chapterIndex}章` }}
            </div>
            <div v-if="filteredChapters.length === 0" class="text-gray-400 text-center py-2 text-sm">
              {{ chapterSearch ? '无匹配章节' : '暂无章节' }}
            </div>
          </div>
        </div>

        <div class="flex-[1] min-h-0 flex flex-col">
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex-shrink-0">
            出场人物
          </label>
          <div class="flex-1 min-h-0 h-32 md:h-auto overflow-y-auto border border-gray-200 dark:border-gray-600 rounded p-2 space-y-1">
            <div 
              v-for="character in editorStore.characters" 
              :key="character.characterId"
              @click="toggleCharacter(character.characterId)"
              :class="[
                'p-2 text-sm rounded transition-colors',
                formData.charactersAppearingIds.includes(character.characterId) 
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border border-green-300 dark:border-green-600' 
                  : 'bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer'
              ]"
            >
              {{ character.name }}
            </div>
            <div v-if="editorStore.characters.length === 0" class="text-gray-400 text-center py-2 text-sm">
              暂无人物
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧：基础设置和生成结果 -->
      <div class="flex-1 space-y-3 md:space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            期望字数 <span class="text-red-500">*</span>
          </label>
          <a-input-number
            v-model:value="formData.wordCount"
            :min="100"
            :max="5000"
            :step="100"
            placeholder="请输入期望生成的字数"
            class="w-full"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            生成章节序号 <span class="text-red-500">*</span>
          </label>
          <a-input-number
            v-model:value="formData.indexChapter"
            placeholder="请输入章节序号，如：1"
            :min="1"
            :max="9999"
            class="w-full"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            大纲参考
          </label>
          <a-radio-group v-model:value="outlineType" class="w-full mb-2">
            <div class="flex gap-4">
              <a-radio value="default">使用AI记忆大纲</a-radio>
              <a-radio value="custom">自定义大纲</a-radio>
              <a-radio value="none">不使用大纲</a-radio>
            </div>
          </a-radio-group>
          <a-textarea
            v-if="outlineType === 'custom'"
            v-model:value="formData.outline"
            placeholder="请输入自定义大纲内容"
            :rows="3"
            class="w-full"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            提示词设置
          </label>
          <a-select
            v-model:value="selectedPromptId"
            placeholder="选择提示词"
            class="w-full"
            allow-clear
          >
            <a-select-option :value="null">默认提示</a-select-option>
            <a-select-option 
              v-for="prompt in availablePrompts" 
              :key="prompt.promptId" 
              :value="prompt.promptId"
            >
              {{ prompt.title }}
            </a-select-option>
          </a-select>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            创作要求
          </label>
          <a-textarea
            v-model:value="formData.askFor"
            placeholder="请描述你希望AI如何续写，比如：增加情感描写、推进剧情发展等"
            :rows="3"
            :maxlength="500"
            show-count
          />
        </div>
      </div>
    </div>

    <!-- 专注模式 -->
    <div v-if="focusMode" class="h-[480px] flex flex-col">
      <!-- 顶部工具栏 -->
      <div class="flex items-center justify-between mb-4 pb-3 border-b border-gray-200 dark:border-gray-600">
        <div class="flex items-center gap-3">
       
          <div class="text-sm text-gray-500 dark:text-gray-400">
            期望字数：{{ formData.wordCount }}字
          </div>
        </div>
        <div v-if="isGenerating" class="flex items-center text-blue-600 text-sm">
          <a-spin size="small" class="mr-2" />
          生成中...
        </div>
      </div>

      <!-- 生成结果区域 -->
      <div class="flex-1 min-h-0 flex flex-col">
        <div class="relative flex-1 min-h-0">
          <a-textarea
            v-model:value="generatedContent"
            :rows="20"
            readonly
            class="font-mono text-sm h-full resize-none"
            :placeholder="isGenerating ? '正在生成内容，请稍候...' : '点击开始生成按钮开始创作'"
          />
          
          <!-- 复制按钮 -->
          <button
            v-if="generatedContent && !isGenerating"
            @click="copyContent"
            class="absolute top-2 right-2 px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors flex items-center gap-1"
          >
            <Icon icon="mdi:content-copy" class="w-4 h-4" />
            复制
          </button>
        </div>

        <!-- 错误信息 -->
        <div v-if="errorMessage" class="mt-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded text-sm text-red-600 dark:text-red-400">
          {{ errorMessage }}
        </div>
      </div>
    </div>

    <!-- 底部按钮 -->
    <template #footer>
      <div class="flex justify-between items-center">
        <div>
        
        </div>
        <div class="flex items-center space-x-4">
          <div class="text-sm text-gray-500 dark:text-gray-400">
            消耗额度：{{ quotaCost }}
          </div>
          <div class="space-x-2">
            <a-button @click="handleCancel">取消</a-button>
            <a-button
              type="primary"
              :loading="isGenerating"
              :disabled="!formData.wordCount"
              @click="handleGenerate"
            >
              {{ isGenerating ? '生成中...' : '开始生成' }}
            </a-button>
          </div>
        </div>
      </div>
    </template>
  </a-modal>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { aiAPI } from '@/api/ai'
import { useEditorStore } from '@/stores/editorStore'
import { chapterAPI } from '@/api/chapter'
import { characterAPI } from '@/api/character'
import { getMyPromptBriefs } from '@/api/prompt'
import { Icon } from '@iconify/vue'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  novelId: {
    type: Number,
    required: true
  }
})

const emit = defineEmits(['update:visible'])

const editorStore = useEditorStore()

// 表单数据
const formData = reactive({
  novelId: props.novelId,
  wordCount: 2000,
  historicalChapterIds: [],
  system: '',
  askFor: '',
  charactersAppearingIds: [],
  outline: '',
  indexChapter: '',
  chartId: null
})

// 大纲类型
const outlineType = ref('default')

// 搜索状态
const chapterSearch = ref('')

// 控制状态
const isGenerating = ref(false)
const generatedContent = ref('')
const errorMessage = ref('')
const focusMode = ref(false)

// 提示词相关
const availablePrompts = ref([])
const selectedPromptId = ref(null)

// 过滤后的章节列表
const filteredChapters = computed(() => {
  if (!chapterSearch.value) {
    return editorStore.chapters
  }
  return editorStore.chapters.filter(chapter => {
    const title = chapter.title || `第${chapter.chapterIndex}章`
    return title.toLowerCase().includes(chapterSearch.value.toLowerCase())
  })
})

// 计算消耗额度 - 根据字数和引用章节数
const quotaCost = computed(() => {
  const wordCount = formData.wordCount || 0
  const chapterCount = formData.historicalChapterIds.length
  
  if (wordCount === 0) return 0
  
  // 根据新的扣费规则计算
  if (wordCount <= 3000) {
    // ≤3000字
    if (chapterCount <= 3) {
      return 1 // 基础扣费
    } else {
      return 2 // 引用章节触发高扣费
    }
  } else {
    // >3000字
    return 2 // 字数触发高扣费（无论引用多少章节都是2分）
  }
})

// 章节和角色切换方法
const toggleChapter = (chapterId) => {
  const index = formData.historicalChapterIds.indexOf(chapterId)
  if (index > -1) {
    // 取消选择
    formData.historicalChapterIds.splice(index, 1)
  } else {
    // 检查是否已达到最大限制
    if (formData.historicalChapterIds.length >= 10) {
      message.warning('暂未对接索引记录，最大只支持10章历史文本')
      return
    }
    formData.historicalChapterIds.push(chapterId)
  }
}

const toggleCharacter = (characterId) => {
  const index = formData.charactersAppearingIds.indexOf(characterId)
  if (index > -1) {
    formData.charactersAppearingIds.splice(index, 1)
  } else {
    formData.charactersAppearingIds.push(characterId)
  }
}

// 监听大纲类型变化
watch(outlineType, (newType) => {
  if (newType === 'default') {
    formData.outline = 'default'
  } else if (newType === 'none') {
    formData.outline = ''
  }
  // custom 类型通过 textarea 手动输入
})

// 获取提示词列表
const fetchPrompts = async () => {
  try {
    const res = await getMyPromptBriefs()
    availablePrompts.value = res.data || []
  } catch (error) {
    console.error('加载提示词失败:', error)
  }
}

// 监听 visible 变化
const visible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})


// 监听提示词选择变化
watch(selectedPromptId, (newValue) => {
  formData.system = newValue ? String(newValue) : ''
})

// 生成内容
const handleGenerate = async () => {
  if (!formData.wordCount) {
    message.error('请输入期望字数')
    return
  }

  if (!formData.indexChapter) {
    message.error('请输入生成章节序号')
    return
  }

  // 设置提示词
  formData.system = selectedPromptId.value ? String(selectedPromptId.value) : ''
  
  // 切换到专注模式
  focusMode.value = true
  isGenerating.value = true
  generatedContent.value = ''
  errorMessage.value = ''

  try {
    const result = await aiAPI.oneClickWrite(
      formData,
      (content, error) => {
        if (error) {
          const errorText = error.error || error
          errorMessage.value = errorText
          isGenerating.value = false
        } else {
          generatedContent.value = content
        }
      }
    )

    if (result.error) {
      errorMessage.value = result.error
    }
  } catch (error) {
    const errorText = error.message || '生成失败，请重试'
    errorMessage.value = errorText
  } finally {
    isGenerating.value = false
    
    // 统一在这里显示错误弹窗
    if (errorMessage.value) {
      message.error(errorMessage.value)
    }
  }
}

// 复制内容
const copyContent = async () => {
  try {
    await navigator.clipboard.writeText(generatedContent.value)
    message.success('内容已复制到剪贴板')
  } catch (error) {
    message.error('复制失败')
  }
}

// 插入到编辑器
const insertToEditor = () => {
  if (generatedContent.value) {
    // 在当前光标位置插入内容
    const currentContent = editorStore.content || ''
    const newContent = currentContent + '\n\n' + generatedContent.value
    editorStore.setContent(newContent)
    message.success('内容已插入到编辑器')
    handleCancel()
  }
}

// 取消/关闭
const handleCancel = () => {
  visible.value = false
  // 重置表单和状态
  setTimeout(() => {
    generatedContent.value = ''
    errorMessage.value = ''
    isGenerating.value = false
    focusMode.value = false
    selectedPromptId.value = null
  }, 300)
}

// 初始化默认选择前两个章节
const initializeDefaultChapters = () => {
  if (editorStore.chapters.length > 0) {
    // 按章节索引排序，选择前两个
    const sortedChapters = [...editorStore.chapters].sort((a, b) => a.chapterIndex - b.chapterIndex)
    formData.historicalChapterIds = sortedChapters.slice(0, 2).map(chapter => chapter.chapterId)
  }
}

// 监听 visible 变化，更新表单数据
watch(() => props.visible, (newVisible) => {
  if (newVisible) {
    formData.novelId = props.novelId
    // 初始化默认选择章节
    initializeDefaultChapters()
    // 加载提示词列表
    fetchPrompts()
  }
})

// 监听章节列表变化，如果当前没有选中章节则初始化
watch(() => editorStore.chapters, () => {
  if (props.visible && formData.historicalChapterIds.length === 0) {
    initializeDefaultChapters()
  }
}, { deep: true })
</script>

<style scoped>
/* 自定义样式 */
:deep(.ant-collapse-ghost > .ant-collapse-item > .ant-collapse-header) {
  padding: 8px 0;
}

:deep(.ant-collapse-ghost > .ant-collapse-item > .ant-collapse-content > .ant-collapse-content-box) {
  padding: 0 0 16px 0;
}

/* 响应式modal宽度 */
:deep(.oneclick-write-modal .ant-modal) {
  width: 900px !important;
  max-width: 95vw;
}

@media (max-width: 768px) {
  :deep(.oneclick-write-modal .ant-modal) {
    width: 95vw !important;
    margin: 0 auto;
  }
}
</style>
