<template>
  <!-- 智能写作工具弹窗 -->
  <a-modal
    v-model:open="visible"
    title="智能写作工具"
    width="900px"
    :footer="null"
    @update:open="handleClose"
  >
    <div class="p-6 max-h-[70vh] overflow-y-auto">
      <div class="text-gray-600 dark:text-gray-400 space-y-6">
        
        <!-- 功能介绍 -->
        <div class="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
          <h3 class="text-lg font-medium text-blue-700 dark:text-blue-300 mb-2 flex items-center gap-2">
            <Icon icon="tabler:sparkles" class="w-5 h-5" />
            AI智能创作助手
          </h3>
          <p class="text-sm text-blue-600 dark:text-blue-400 mb-2">
            通过Agent模式，AI可以直接调用各种专业工具来协助您的小说创作，实现更加智能和高效的写作体验。
          </p>
          <div class="text-xs text-blue-500 dark:text-blue-400 font-medium">
            <Icon icon="tabler:tools" class="w-3 h-3 inline mr-1" />
            当前可用工具：16个专业写作工具
          </div>
        </div>

        <!-- 工具分类 -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          <!-- 章节管理工具 (3个) -->
          <div class="space-y-3">
            <h4 class="font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
              <Icon icon="tabler:book" class="w-5 h-5 text-green-600" />
              章节管理工具 <span class="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">3个</span>
            </h4>
            <div class="space-y-2 ml-7">
              <div class="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div class="font-medium text-sm mb-1 flex items-center gap-2">
                  <Icon icon="tabler:list" class="w-4 h-4" />
                  获取章节列表
                </div>
                <p class="text-xs text-gray-500 dark:text-gray-400">获取小说所有章节的ID、标题、序号、字数等信息</p>
              </div>
              <div class="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div class="font-medium text-sm mb-1 flex items-center gap-2">
                  <Icon icon="tabler:file-plus" class="w-4 h-4" />
                  创建新章节
                </div>
                <p class="text-xs text-gray-500 dark:text-gray-400">为小说添加新章节，支持设置标题和内容（限15000字）</p>
              </div>
              <div class="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div class="font-medium text-sm mb-1 flex items-center gap-2">
                  <Icon icon="tabler:edit" class="w-4 h-4" />
                  更新章节标题
                </div>
                <p class="text-xs text-gray-500 dark:text-gray-400">修改指定章节的标题，优化章节结构</p>
              </div>
            </div>
          </div>

          <!-- 章节内容工具 (4个) -->
          <div class="space-y-3">
            <h4 class="font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
              <Icon icon="tabler:file-text" class="w-5 h-5 text-blue-600" />
              章节内容工具 <span class="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">4个</span>
            </h4>
            <div class="space-y-2 ml-7">
              <div class="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div class="font-medium text-sm mb-1 flex items-center gap-2">
                  <Icon icon="tabler:file-text" class="w-4 h-4" />
                  读取章节全文
                </div>
                <p class="text-xs text-gray-500 dark:text-gray-400">获取章节完整正文内容，支持行数限制</p>
              </div>
              <div class="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div class="font-medium text-sm mb-1 flex items-center gap-2">
                  <Icon icon="tabler:file-description" class="w-4 h-4" />
                  读取章节草稿
                </div>
                <p class="text-xs text-gray-500 dark:text-gray-400">获取章节草稿版本，编辑过程预览</p>
              </div>
              <div class="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div class="font-medium text-sm mb-1 flex items-center gap-2">
                  <Icon icon="tabler:clipboard-text" class="w-4 h-4" />
                  读取章节摘要
                </div>
                <p class="text-xs text-gray-500 dark:text-gray-400">快速了解章节要点和情节梳理</p>
              </div>
              <div class="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div class="font-medium text-sm mb-1 flex items-center gap-2">
                  <Icon icon="tabler:bookmark" class="w-4 h-4" />
                  读取章节结尾
                </div>
                <p class="text-xs text-gray-500 dark:text-gray-400">获取章节结尾部分，检查情节连贯性</p>
              </div>
            </div>
          </div>

          <!-- 章节编辑工具 (2个) -->
          <div class="space-y-3">
            <h4 class="font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
              <Icon icon="tabler:edit" class="w-5 h-5 text-orange-600" />
              章节编辑工具 <span class="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded">2个</span>
            </h4>
            <div class="space-y-2 ml-7">
              <div class="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div class="font-medium text-sm mb-1 flex items-center gap-2">
                  <Icon icon="tabler:refresh" class="w-4 h-4" />
                  替换章节草稿
                </div>
                <p class="text-xs text-gray-500 dark:text-gray-400">完全替换章节草稿内容，适合大幅重写</p>
              </div>
              <div class="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div class="font-medium text-sm mb-1 flex items-center gap-2">
                  <Icon icon="tabler:git-merge" class="w-4 h-4" />
                  应用差异补丁
                </div>
                <p class="text-xs text-gray-500 dark:text-gray-400">基于unified diff格式进行精确修改</p>
              </div>
            </div>
          </div>

          <!-- 角色管理工具 (3个) -->
          <div class="space-y-3">
            <h4 class="font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
              <Icon icon="tabler:users" class="w-5 h-5 text-purple-600" />
              角色管理工具 <span class="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded">3个</span>
            </h4>
            <div class="space-y-2 ml-7">
              <div class="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div class="font-medium text-sm mb-1 flex items-center gap-2">
                  <Icon icon="tabler:users" class="w-4 h-4" />
                  获取角色列表
                </div>
                <p class="text-xs text-gray-500 dark:text-gray-400">查看小说中所有角色的基本信息</p>
              </div>
              <div class="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div class="font-medium text-sm mb-1 flex items-center gap-2">
                  <Icon icon="tabler:user" class="w-4 h-4" />
                  获取角色详情
                </div>
                <p class="text-xs text-gray-500 dark:text-gray-400">获取特定角色的详细设定和描述</p>
              </div>
              <div class="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div class="font-medium text-sm mb-1 flex items-center gap-2">
                  <Icon icon="tabler:user-edit" class="w-4 h-4" />
                  更新角色信息
                </div>
                <p class="text-xs text-gray-500 dark:text-gray-400">修改角色的详细信息和设定</p>
              </div>
            </div>
          </div>

          <!-- 搜索与分析工具 (3个) -->
          <div class="space-y-3">
            <h4 class="font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
              <Icon icon="tabler:search" class="w-5 h-5 text-cyan-600" />
              搜索与分析工具 <span class="text-xs bg-cyan-100 text-cyan-700 px-2 py-0.5 rounded">3个</span>
            </h4>
            <div class="space-y-2 ml-7">
              <div class="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div class="font-medium text-sm mb-1 flex items-center gap-2">
                  <Icon icon="tabler:search" class="w-4 h-4" />
                  内容搜索定位
                </div>
                <p class="text-xs text-gray-500 dark:text-gray-400">在章节中搜索关键词，支持单章节或全局搜索</p>
              </div>
              <div class="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div class="font-medium text-sm mb-1 flex items-center gap-2">
                  <Icon icon="tabler:chart-bar" class="w-4 h-4" />
                  获取图表列表
                </div>
                <p class="text-xs text-gray-500 dark:text-gray-400">查看小说相关的图表资源列表</p>
              </div>
              <div class="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div class="font-medium text-sm mb-1 flex items-center gap-2">
                  <Icon icon="tabler:chart-line" class="w-4 h-4" />
                  获取图表详情
                </div>
                <p class="text-xs text-gray-500 dark:text-gray-400">查看具体图表内容和数据分析</p>
              </div>
            </div>
          </div>

          <!-- 大纲工具 (1个) -->
          <div class="space-y-3">
            <h4 class="font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
              <Icon icon="tabler:list-tree" class="w-5 h-5 text-indigo-600" />
              大纲工具 <span class="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded">1个</span>
            </h4>
            <div class="space-y-2 ml-7">
              <div class="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div class="font-medium text-sm mb-1 flex items-center gap-2">
                  <Icon icon="tabler:clipboard-list" class="w-4 h-4" />
                  获取小说大纲
                </div>
                <p class="text-xs text-gray-500 dark:text-gray-400">读取AI记忆大纲内容，查看故事框架</p>
              </div>
            </div>
          </div>

        </div>

        <!-- 使用提示 -->
        <div class="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-lg">
          <h4 class="font-medium text-amber-700 dark:text-amber-300 mb-2 flex items-center gap-2">
            <Icon icon="tabler:bulb" class="w-4 h-4" />
            使用提示
          </h4>
          <ul class="text-sm text-amber-600 dark:text-amber-400 space-y-1">
            <li>• 在对话中直接描述您的需求，AI会自动选择合适的工具</li>
            <li>• 比如说"帮我创建一个新章节"，AI就会调用创建章节工具</li>
            <li>• 说"查看一下主角的设定"，AI会调用角色详情工具</li>
            <li>• 越详细的描述，AI越能精准地使用工具协助您</li>
          </ul>
        </div>

      </div>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import { Modal as AModal } from 'ant-design-vue'

// Props
interface Props {
  open?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  open: false
})

// Emits
const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

// 弹窗显示状态
const visible = ref(props.open)

// 监听props变化
watch(() => props.open, (newVal) => {
  visible.value = newVal
}, { immediate: true })

// 关闭弹窗
const handleClose = (value: boolean) => {
  visible.value = value
  emit('update:open', value)
}
</script>
