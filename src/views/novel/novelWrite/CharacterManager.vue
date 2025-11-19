<template>
  <div class="flex flex-col h-full">
    <!-- 标题栏 -->
    <div class="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
      <div class="flex flex-wrap items-center gap-3 mb-3">
        <h2 class="text-base font-medium text-gray-900 dark:text-gray-100 mr-auto">角色管理</h2>
        <button
          @click="openCharacterDialog()"
          class="py-1.5 px-3 text-xs font-medium bg-gray-900 hover:bg-gray-800 text-white rounded-md shadow-sm
               transition-colors dark:bg-gray-700 dark:hover:bg-gray-600 flex items-center gap-1.5 whitespace-nowrap order-last"
        >
          <Icon icon="tabler:plus" class="w-3.5 h-3.5" />
          添加角色
        </button>
      </div>
      
      <div class="w-full max-w-md">
        <div class="relative w-full">
          <input
            v-model="searchText"
            type="text"
            placeholder="搜索角色"
            class="w-full py-1.5 pl-8 pr-3 text-sm rounded-md border border-gray-300 dark:border-gray-600 
                   bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300
                   focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 
                   transition-colors"
          />
          <div class="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500">
            <Icon icon="tabler:search" class="w-4 h-4" />
          </div>
          <button 
            v-if="searchText"
            @click="searchText = ''"
            class="absolute right-2.5 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
          >
            <Icon icon="tabler:x" class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
    
    <!-- 内容区域 -->
    <div class="flex-1 overflow-y-auto p-2 relative">
      <!-- 加载状态 -->
      <div v-if="loading" class="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-gray-800/80 z-10">
        <a-spin size="medium" />
      </div>
      
      <!-- 空状态 -->
      <div v-else-if="characters.length === 0" class="flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400">
        <Icon icon="tabler:users" class="w-12 h-12 mb-3" />
        <p>暂无角色，点击右上角添加</p>
      </div>
      
      <!-- 搜索无结果 -->
      <div v-else-if="filteredCharacters.length === 0" class="flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400">
        <Icon icon="tabler:search-off" class="w-12 h-12 mb-3" />
        <p>未找到匹配的角色</p>
        <button 
          @click="searchText = ''" 
          class="mt-2 px-3 py-1.5 text-sm text-gray-700 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-300 dark:hover:text-white dark:hover:bg-gray-700/50 rounded-md transition-colors"
        >
          清除搜索
        </button>
      </div>
      
      <!-- 角色列表 -->
      <div v-else class="space-y-4">
        <div v-for="character in filteredCharacters" :key="character.characterId"
             class="border border-gray-200/80 dark:border-gray-700/60 rounded-xl p-4 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors shadow-sm">
          <div class="flex items-center justify-between mb-3">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-full bg-gradient-to-br from-gray-800 to-gray-600 flex items-center justify-center text-white font-medium">
                {{ character.name.charAt(0) }}
              </div>
              <div class="text-base font-medium text-gray-800 dark:text-gray-200">{{ character.name }}</div>
            </div>
            
            <!-- 编辑和删除按钮 -->
            <div class="flex items-center gap-2">
              <button
                @click="openCharacterDialog(character)"
                class="p-1.5 text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:hover:bg-gray-700 dark:hover:text-white rounded-full transition-colors"
              >
                <Icon icon="tabler:edit" class="w-3.5 h-3.5" />
              </button>
              <!-- 删除按钮 - 直接点击触发函数 -->
              <button
                @click="confirmDelete(character)"
                class="p-1.5 text-red-500 hover:text-white hover:bg-red-500 dark:hover:bg-red-600 dark:text-red-400 rounded-full transition-colors ml-1 flex items-center justify-center"
                style="min-width: 24px; min-height: 24px;"
                title="删除角色"
              >
                <Icon icon="tabler:trash" class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          
          <!-- 角色属性 -->
          <div class="space-y-1.5">
            <div v-for="(attr, index) in parseDescription(character.description)" :key="index"
                 class="grid grid-cols-6 gap-2 text-sm">
              <div class="col-span-1 text-gray-500 dark:text-gray-400 font-medium">{{ attr.key }}</div>
              <div class="col-span-5 text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{{ attr.value }}</div>
            </div>
          </div>
          
          <div class="mt-2 text-xs text-gray-400 dark:text-gray-500">
            创建时间: {{ formatDate(character.createTime) }}
          </div>
        </div>
      </div>
    </div>
    
    <!-- 使用 CharacterDialog 组件 -->
    <CharacterDialog
      v-model="dialogVisible"
      :character="currentCharacter"
      :attributes="currentAttributes"
      :is-edit="isEdit"
      :loading="saving"
      @cancel="handleDialogCancel"
      @confirm="saveCharacter"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, watch, computed, h } from 'vue'
import { useEditorStore } from '@/stores/editorStore'
import { characterAPI } from '@/api/character'
import { message, Spin as ASpin, Modal } from 'ant-design-vue'
import { Icon } from "@iconify/vue"
import CharacterDialog from '@/components/CharacterDialog.vue'

const editor = useEditorStore()
const props = defineProps({
  active: {
    type: Boolean,
    default: false
  }
})

// 角色列表和加载状态
const characters = ref([])
const loading = ref(false)
const saving = ref(false)
const searchText = ref('')

// 过滤后的角色列表
const filteredCharacters = computed(() => {
  if (!searchText.value) return characters.value
  
  const query = searchText.value.toLowerCase().trim()
  return characters.value.filter(character => {
    // 搜索名称
    if (character.name.toLowerCase().includes(query)) return true
    
    // 搜索属性
    const attrs = parseDescription(character.description)
    return attrs.some(attr => 
      attr.key.toLowerCase().includes(query) || 
      attr.value.toLowerCase().includes(query)
    )
  })
})

// CharacterDialog 相关状态
const dialogVisible = ref(false)
const isEdit = ref(false)
const currentCharacter = ref(null)
const currentAttributes = ref([])

// 只在激活时获取角色数据
watch(() => props.active, async (newVal) => {
  if (newVal && editor.novelId) {
    await fetchCharacters()
  }
}, { immediate: true })

// 解析角色描述
const parseDescription = (description) => {
  try {
    return JSON.parse(description) || []
  } catch (e) {
    return []
  }
}

// 格式化日期
const formatDate = (timestamp) => {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  return date.toLocaleString()
}

// 获取角色列表
const fetchCharacters = async () => {
  if (!editor.novelId) return
  
  loading.value = true
  try {
    const res = await characterAPI.getList(editor.novelId)
    if (res.code === 200) {
      characters.value = res.data || []
    } else {
      message.error(res.msg || '获取角色列表失败')
    }
  } catch (error) {
    console.error('获取角色列表失败:', error)
    message.error('获取角色列表失败')
  } finally {
    loading.value = false
  }
}

// 打开角色编辑对话框
const openCharacterDialog = (character = null) => {
  isEdit.value = !!character
  
  if (character) {
    // 编辑现有角色
    currentCharacter.value = {
      name: character.name,
      characterId: character.characterId,
      description: character.description
    }
    currentAttributes.value = parseDescription(character.description)
  } else {
    // 创建新角色
    currentCharacter.value = {
      name: '',
      description: '[]'
    }
    // 默认属性
    currentAttributes.value = [
      { key: '性格', value: '' }
    ]
  }
  
  dialogVisible.value = true
}

// 处理对话框取消
const handleDialogCancel = () => {
  dialogVisible.value = false
}

// 保存角色
const saveCharacter = async (characterData) => {
  saving.value = true
  
  try {
    let res
    if (isEdit.value) {
      // 编辑角色
      res = await characterAPI.update({
        characterId: characterData.characterId || currentCharacter.value.characterId,
        name: characterData.name,
        description: characterData.description
      })
    } else {
      // 创建角色：仅走 AI 生成模式
      if (!characterData?.aiInput || !characterData.aiInput.trim()) {
        message.warning('请输入用于生成角色的自然语言描述')
        return
      }
      res = await characterAPI.createByInput({
        novelId: editor.novelId,
        input: characterData.aiInput.trim()
      })
    }
    
    if (res.code === 200) {
      message.success(isEdit.value ? '角色编辑成功' : '角色创建成功')
      dialogVisible.value = false
      
      // 本地刷新角色列表
      fetchCharacters()
      
      // 关键修复：强制更新编辑器全局角色数据，确保@提及功能能获取最新角色
      editor.fetchCharacters(editor.novelId)
    } else {
      message.error(res.msg || (isEdit.value ? '角色编辑失败' : '角色创建失败'))
    }
  } catch (error) {
    console.error(isEdit.value ? '编辑角色失败:' : '创建角色失败:', error)
    message.error(isEdit.value ? '角色编辑失败' : '角色创建失败')
  } finally {
    saving.value = false
  }
}

// 确认删除对话框
const confirmDelete = (character) => {
  if (!character) return
  
  Modal.confirm({
    title: '删除角色',
    content: `确定要删除角色「${character.name}」吗？`,
    okText: '确定删除',
    cancelText: '取消',
    okType: 'danger',
    okButtonProps: { type: 'primary', danger: true },
    centered: true,
    icon: h('span', { class: 'text-red-500' }, [h(Icon, { icon: 'tabler:trash', width: '20', height: '20' })]),
    onOk: () => deleteCharacter(character)
  })
}

// 删除角色
const deleteCharacter = async (character) => {
  if (!character) return
  
  try {
    const res = await characterAPI.delete({ characterId: character.characterId })
    if (res.code === 200) {
      message.success('角色删除成功')
      
      // 本地刷新角色列表
      fetchCharacters()
      
      // 关键修复：强制更新编辑器全局角色数据，确保@提及功能能获取最新角色
      editor.fetchCharacters(editor.novelId)
    } else {
      message.error(res.msg || '角色删除失败')
    }
  } catch (error) {
    console.error('删除角色失败:', error)
    message.error('角色删除失败')
  }
}
</script> 

<style>
/* 通过自定义类名限制样式范围 */
.character-delete-popconfirm {
  width: 200px !important;
  min-width: 200px !important;
  font-size: 14px !important;
  color: #606266 !important;
}
</style>

<style scoped>
/* 组件内部样式 */
</style> 