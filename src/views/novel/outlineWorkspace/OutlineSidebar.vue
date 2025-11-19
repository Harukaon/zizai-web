<template>
  <div class="h-full flex flex-col bg-white dark:bg-gray-800">
    <!-- 侧边栏头部 -->
    <div class="flex-shrink-0 px-4 py-3 border-b border-gray-200 dark:border-gray-700">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-medium text-gray-700 dark:text-gray-300">细纲管理</h3>
        <button 
          @click="handleNewOutline"
          class="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded"
          title="新建细纲"
        >
          <Icon icon="tabler:plus" class="w-4 h-4" />
        </button>
      </div>
    </div>
    
    <!-- AI记忆大纲菜单 -->
    <div class="flex-shrink-0 px-4 py-2 border-b border-gray-200 dark:border-gray-700">
      <div class="flex items-center gap-2">
        <button 
          @click="handleViewOutline"
          class="flex-1 flex items-center px-3 py-2 text-left rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          :class="{
            'bg-gray-100 dark:bg-gray-700': isOutlineSelected
          }"
        >
          <Icon icon="tabler:brain" class="w-4 h-4 text-gray-600 dark:text-gray-400 mr-2 flex-shrink-0" />
          <span class="text-sm font-medium text-gray-700 dark:text-gray-300">AI记忆大纲</span>
        </button>
        
        <Tooltip placement="right">
          <template #title>
            <div class="text-xs max-w-xs">
              <div class="font-medium mb-1">AI记忆大纲说明：</div>
              <div class="mb-2">• AI可以直接阅读到此区域的内容</div>
              <div class="mb-2">• 其他细纲区域AI无法直接访问</div>
              <div class="mb-2">• 建议动态更新记忆内容，让AI专注编写特定事件</div>
              <div>• 避免上帝视角导致的剧情不连贯和突兀问题</div>
            </div>
          </template>
          <Icon 
            icon="tabler:help-circle" 
            class="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-pointer transition-colors" 
          />
        </Tooltip>
      </div>
    </div>
    
    <!-- 大纲列表 -->
    <div class="flex-1 overflow-y-auto p-3">
      <!-- 加载状态 -->
      <div v-if="detailOutlineStore.loading" class="flex items-center justify-center py-8">
        <Icon icon="tabler:loader-2" class="w-4 h-4 text-gray-400 animate-spin" />
        <span class="ml-2 text-xs text-gray-400">加载中...</span>
      </div>
      
      <!-- 空状态 -->
      <div v-else-if="detailOutlineStore.outlineTreeData.length === 0" class="flex flex-col items-center justify-center py-8">
        <Icon icon="tabler:file-off" class="w-8 h-8 text-gray-300 dark:text-gray-600 mb-2" />
        <p class="text-xs text-gray-400 text-center">
          暂无细纲，点击 + 创建
        </p>
      </div>
      
      <!-- 树形大纲列表 -->
      <div v-else class="space-y-2">
        <div v-for="typeGroup in detailOutlineStore.outlineTreeData" :key="typeGroup.type" class="group-container">
          <!-- 类型组标题 -->
          <div 
            class="flex items-center py-2 cursor-pointer select-none justify-between"
            @click="toggleGroupExpanded(typeGroup.type)"
          >
            <div class="flex items-center">
              <Icon :icon="typeGroup.icon" class="w-4 h-4 text-gray-500 mr-2 flex-shrink-0" />
              <span class="text-sm font-medium text-gray-600 dark:text-gray-300">
                {{ typeGroup.label }}
              </span>
            </div>
            <Icon 
              icon="tabler:chevron-right"
              class="w-4 h-4 text-gray-400 flex-shrink-0 transition-transform duration-200" 
              :class="{ 'rotate-90': expandedGroups.has(typeGroup.type) }"
            />
          </div>
          
          <!-- 类型组下的细纲项目 -->
          <div v-show="expandedGroups.has(typeGroup.type)" class="ml-2">
            <draggable
              v-model="typeGroup.children"
              @end="(evt) => handleDragEnd(evt, typeGroup.type)"
              item-key="detailOutlineId"
              class="space-y-1"
              ghost-class="outline-drag-ghost"
              chosen-class="outline-drag-chosen"
              drag-class="outline-drag-active"
              handle=".drag-handle"
            >
              <template #item="{ element }">
                <div class="group relative">
                  <div 
                    class="flex items-center px-3 rounded-lg cursor-pointer transition-colors h-9 relative"
                    :class="{
                      'bg-gray-100 dark:bg-gray-700': detailOutlineStore.currentSelectedOutline?.detailOutlineId === element.detailOutlineId,
                      'hover:bg-[#F0F0EF] dark:hover:bg-gray-800': detailOutlineStore.currentSelectedOutline?.detailOutlineId !== element.detailOutlineId
                    }"
                    @click="handleSelectOutline(element)"
                    @contextmenu.prevent="handleRightClick($event, element)"
                  >
                    <!-- 拖拽手柄 -->
                    <div class="drag-handle opacity-0 group-hover:opacity-100 transition-opacity mr-1 cursor-grab active:cursor-grabbing">
                      <Icon icon="tabler:grip-vertical" class="w-3 h-3 text-gray-400" />
                    </div>
                    
                    <Icon icon="tabler:file-text" class="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                    <div class="flex-1 min-w-0">
                      <div class="text-sm text-gray-600 dark:text-gray-300 truncate font-medium">
                        {{ element.title }}
                      </div>
                    </div>
                    
                    <!-- 删除按钮 -->
                    <div class="opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        @click.stop="handleDeleteOutline(element)"
                        class="p-1 text-gray-400 hover:text-red-500 rounded"
                        title="删除"
                      >
                        <Icon icon="tabler:trash" class="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </template>
            </draggable>
          </div>
        </div>
      </div>
    </div>
    
    
    <!-- 新建细纲模态窗 -->
    <Modal
      v-model:open="showNewOutlineModal"
      title="新建细纲"
      ok-text="创建"
      cancel-text="取消"
      :confirm-loading="detailOutlineStore.saving"
      @ok="handleCreateOutline"
      @cancel="handleCancelCreate"
    >
      <div class="py-4">
        <!-- 细纲类型 -->
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            细纲类型 <span class="text-red-500">*</span>
          </label>
          <AutoComplete
            v-model:value="newOutlineForm.outlineType"
            :options="outlineTypeOptions"
            placeholder="选择或输入细纲类型"
            :filter-option="false"
            @search="handleSearchType"
            class="w-full"
          />
        </div>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch, onUnmounted } from 'vue'
import { Modal, message, AutoComplete, Tooltip } from 'ant-design-vue'
import { Icon } from '@iconify/vue'
import { useDetailOutlineStore } from '@/stores/detailOutlineStore'
import { useEditorStore } from '@/stores/editorStore'
import { outlineAPI } from '@/api/outline'
import draggable from 'vuedraggable'

const detailOutlineStore = useDetailOutlineStore()
const editor = useEditorStore()

// ========== 本地状态 ==========
const expandedGroups = ref(new Set()) // 展开的组
const selectedOutlines = ref(new Set()) // 批量选中的细纲
const showNewOutlineModal = ref(false) // 新建细纲弹窗
const isOutlineSelected = ref(false) // AI记忆大纲是否被选中

// 新建细纲表单数据
const newOutlineForm = ref({
  outlineType: '章节细纲'
})

// 预定义的细纲类型选项
const defaultTypeOptions = [
  { label: '章节细纲', value: '章节细纲' },
  { label: '角色细纲', value: '角色细纲' },
  { label: '世界观', value: '世界观' },
  { label: '剧情线', value: '剧情线' }
]

// 当前显示的类型选项（包括搜索结果）
const outlineTypeOptions = ref([...defaultTypeOptions])

// ========== 监听器 ==========
// 默认展开所有组
watch(() => detailOutlineStore.outlineTreeData, (newData) => {
  if (newData && newData.length > 0) {
    expandedGroups.value = new Set(newData.map(group => group.type))
  }
}, { immediate: true })

// 监听当前选中的细纲项变化，同步AI记忆大纲的选中状态
watch(() => detailOutlineStore.currentSelectedOutline, (newOutline) => {
  if (newOutline && newOutline.detailOutlineId === 'outline') {
    isOutlineSelected.value = true
  } else {
    isOutlineSelected.value = false
  }
}, { immediate: true })

// ========== 生命周期 ==========
onMounted(() => {
  // 组件挂载时的初始化逻辑可以放在这里
})

// ========== 组操作 ==========
const toggleGroupExpanded = (groupType) => {
  if (expandedGroups.value.has(groupType)) {
    expandedGroups.value.delete(groupType)
  } else {
    expandedGroups.value.add(groupType)
  }
  // 触发响应式更新
  expandedGroups.value = new Set(expandedGroups.value)
}

// ========== 细纲操作 ==========
const handleSelectOutline = async (outline) => {
  // 如果当前有未保存的修改，自动保存
  if (detailOutlineStore.hasContentChanged) {
    // 自动保存当前修改
    const success = await handleSaveCurrentOutline()
    if (!success) return // 保存失败则不切换
  }
  
  // 清除AI记忆大纲选中状态
  isOutlineSelected.value = false
  
  // 选中细纲项
  detailOutlineStore.selectOutlineItem(outline)
}

const handleNewOutline = () => {
  // 重置表单数据
  newOutlineForm.value = {
    outlineType: '章节细纲'
  }
  showNewOutlineModal.value = true
}

const handleEditOutline = (outline) => {
  // 选中并编辑细纲
  detailOutlineStore.selectOutlineItem(outline)
}

const handleDeleteOutline = (outline) => {
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除细纲"${outline.title}"吗？此操作不可撤销。`,
    okText: '删除',
    okType: 'danger',
    cancelText: '取消',
    centered: true,
    async onOk() {
      await detailOutlineStore.deleteDetailOutline(outline.detailOutlineId)
    },
    onCancel() {
      // 用户取消删除
    }
  })
}

// 查看AI记忆大纲
const handleViewOutline = async () => {
  try {
    // 清除细纲选择状态
    detailOutlineStore.clearSelection()
    isOutlineSelected.value = true
    
    // 使用store方法获取AI记忆大纲内容
    const content = await detailOutlineStore.fetchOutlineContent(editor.novelId)
    
    // 设置编辑内容为大纲内容
    detailOutlineStore.currentEditingContent = content || '在此输入内容'
    detailOutlineStore.originalContent = content || ''
    
    // 创建一个虚拟的大纲对象用于显示
    detailOutlineStore.currentSelectedOutline = {
      detailOutlineId: 'outline',
      title: 'AI记忆大纲',
      outlineType: '大纲',
      content: content || ''
    }
  } catch (error) {
    console.error('获取AI记忆大纲失败:', error)
    message.error('获取AI记忆大纲失败')
  }
}

const handleSaveCurrentOutline = async () => {
  const current = detailOutlineStore.currentSelectedOutline
  if (!current) return false
  
  const data = {
    detailOutlineId: current.detailOutlineId,
    novelId: detailOutlineStore.currentNovelId,
    outlineType: current.outlineType,
    title: current.title,
    content: detailOutlineStore.currentEditingContent,
    sortOrder: current.sortOrder
  }
  
  return await detailOutlineStore.saveDetailOutline(data)
}

const handleBatchDelete = () => {
  if (selectedOutlines.value.size === 0) {
    message.warning('请先选择要删除的细纲项')
    return
  }
  
  Modal.confirm({
    title: '批量删除确认',
    content: `确定要删除选中的 ${selectedOutlines.value.size} 个细纲项吗？此操作不可撤销。`,
    okText: '删除',
    okType: 'danger',
    cancelText: '取消',
    centered: true,
    async onOk() {
      // 批量删除逻辑
      const deletePromises = Array.from(selectedOutlines.value).map(outlineId => 
        detailOutlineStore.deleteDetailOutline(outlineId)
      )
      
      try {
        await Promise.all(deletePromises)
        selectedOutlines.value.clear()
        message.success('批量删除完成')
      } catch (error) {
        console.error('批量删除失败:', error)
        message.error('批量删除失败')
      }
    },
    onCancel() {
      // 用户取消批量删除
    }
  })
}

// 处理拖拽排序
const handleDragEnd = async (evt, outlineType) => {
  const { oldIndex, newIndex } = evt
  
  if (oldIndex === newIndex) return
  
  // 获取当前类型的细纲列表
  const typeGroup = detailOutlineStore.outlineTreeData.find(group => group.type === outlineType)
  if (!typeGroup || !typeGroup.children) return
  
  // 重新计算所有项的sortOrder
  const sortUpdates = typeGroup.children.map((item, index) => ({
    detailOutlineId: item.detailOutlineId,
    sortOrder: index + 1
  }))
  
  try {
    // 批量更新排序
    await detailOutlineStore.updateBatchSort(sortUpdates)
  } catch (error) {
    console.error('拖拽排序失败:', error)
    message.error('排序更新失败')
  }
}

const handleRefresh = () => {
  if (detailOutlineStore.currentNovelId) {
    detailOutlineStore.fetchDetailOutlineList(detailOutlineStore.currentNovelId)
  }
}

const handleRightClick = (event, outline) => {
  // 可以在这里实现右键菜单功能
  console.log('右键点击细纲:', outline)
}

// ========== 新建细纲处理 ==========
const handleCreateOutline = async () => {
  // 创建细纲数据，使用默认标题
  const newOutlineData = {
    novelId: detailOutlineStore.currentNovelId,
    outlineType: newOutlineForm.value.outlineType,
    title: '未命名文件',
    content: '',
    sortOrder: 0
  }
  
  const success = await detailOutlineStore.saveDetailOutline(newOutlineData)
  if (success) {
    message.success('创建成功')
    showNewOutlineModal.value = false
    // 重置表单
    newOutlineForm.value = {
      outlineType: '章节细纲'
    }
    return true
  }
  return false
}

const handleCancelCreate = () => {
  showNewOutlineModal.value = false
  // 重置表单
  newOutlineForm.value = {
    outlineType: '章节细纲'
  }
}

// ========== 类型搜索处理 ==========
const handleSearchType = (searchValue) => {
  if (!searchValue) {
    // 没有搜索词时显示默认选项
    outlineTypeOptions.value = [...defaultTypeOptions]
  } else {
    // 过滤现有选项
    const filtered = defaultTypeOptions.filter(option =>
      option.label.toLowerCase().includes(searchValue.toLowerCase())
    )
    
    // 如果搜索词不在现有选项中，添加为新选项
    const exactMatch = filtered.find(option => option.value === searchValue)
    if (!exactMatch && searchValue.trim()) {
      filtered.unshift({ label: searchValue, value: searchValue })
    }
    
    outlineTypeOptions.value = filtered
  }
}

</script>

<style scoped>
/* 拖拽样式 */
.outline-drag-ghost {
  opacity: 0.5;
  background: #c8ebfb;
  border: 2px dashed #007acc;
}

.outline-drag-chosen {
  opacity: 0.8;
}

.outline-drag-active {
  transform: rotate(5deg);
}

/* 暗黑模式下的拖拽样式 */
.dark .outline-drag-ghost {
  background: #374151;
  border-color: #6b7280;
}
</style>

<style scoped>
/* 自定义滚动条 */
.overflow-y-auto::-webkit-scrollbar {
  width: 4px;
}

.overflow-y-auto::-webkit-scrollbar-track {
  background: transparent;
}

.overflow-y-auto::-webkit-scrollbar-thumb {
  background: rgb(156 163 175 / 0.3);
  border-radius: 2px;
}

.overflow-y-auto::-webkit-scrollbar-thumb:hover {
  background: rgb(156 163 175 / 0.5);
}
</style>
