<!-- 角色列表编辑组件 -->
<template>
  <div class="h-full flex flex-col">
    <!-- 加载状态 -->
    <div v-if="loading" class="flex-1 flex items-center justify-center">
      <div class="animate-spin rounded-full h-8 w-8 md:h-10 md:w-10 border-b-2 border-gray-900 dark:border-gray-300"></div>
    </div>

    <div v-else class="flex-1 flex flex-col">
      <!-- 添加角色按钮 -->
      <div class="flex justify-end mb-3 md:mb-4">
        <button
          class="px-3 py-1.5 md:px-5 md:py-2.5 text-white bg-gray-900 dark:bg-gray-800 rounded-lg hover:bg-gray-800 dark:hover:bg-gray-700 transition-colors duration-200 flex items-center gap-1 md:gap-2 shadow-sm text-sm md:text-base"
          @click="openCharacterDialog()"
        >
          <svg class="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          <span>添加角色</span>
        </button>
      </div>

      <!-- 角色列表 -->
      <div class="flex-1 overflow-y-auto custom-scrollbar">
        <div v-if="localCharacters.length === 0" class="flex-1 flex items-center justify-center py-6 md:py-10">
          <div class="text-center">
            <div class="w-12 h-12 md:w-16 md:h-16 mx-auto mb-3 md:mb-4 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
              <svg class="w-6 h-6 md:w-8 md:h-8 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
            </div>
            <p class="text-xs md:text-sm text-gray-500 dark:text-gray-400">暂无角色，请添加角色</p>
          </div>
        </div>

        <div v-else class="space-y-3 md:space-y-4 pb-2 md:pb-4">
          <div
            v-for="(character, index) in localCharacters"
            :key="index"
            class="group relative bg-white dark:bg-gray-800 rounded-lg md:rounded-xl border border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 shadow-sm hover:shadow transition-all duration-300 h-[150px] md:h-[180px] p-3 md:p-6"
          >
            <!-- 角色名称区域 -->
            <div class="flex justify-between items-start">
              <div class="flex items-center gap-2 md:gap-3">
                <div class="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl bg-gradient-to-br from-purple-100 to-blue-50 dark:from-purple-900 dark:to-blue-950 flex items-center justify-center text-gray-700 dark:text-gray-300 font-medium text-base md:text-lg shrink-0">
                  {{ character.name.charAt(0) || '?' }}
                </div>
                <h4 class="text-base md:text-xl font-medium text-gray-800 dark:text-gray-200 truncate">
                  {{ character.name }}
                </h4>
              </div>
              <button
                class="opacity-0 group-hover:opacity-100 text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 transition-all duration-200 shrink-0"
                @click.stop="removeCharacter(index)"
              >
                <svg class="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <!-- 属性列表 -->
            <div class="mt-3 md:mt-5 grid grid-cols-2 gap-2 md:gap-3 overflow-hidden max-h-[60px] md:max-h-[80px]">
              <div 
                v-for="(attr, attrIndex) in parseDescription(character.description).filter(attr => attr.value && attr.value.trim())" 
                :key="attrIndex"
                class="flex items-start gap-1 md:gap-2 text-gray-600 dark:text-gray-300"
              >
                <span class="px-1.5 py-0.5 md:px-2 md:py-0.5 text-xs md:text-sm bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-400 rounded-lg shrink-0">
                  {{ attr.key }}
                </span>
                <span class="flex-1 text-xs md:text-sm line-clamp-1">
                  {{ attr.value }}
                </span>
              </div>
            </div>

            <!-- 编辑按钮 -->
            <div class="absolute inset-x-3 md:inset-x-6 bottom-3 md:bottom-6 flex justify-end">
              <button
                class="opacity-0 group-hover:opacity-100 px-3 py-1 md:px-4 md:py-1.5 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-all duration-200 flex items-center gap-1 md:gap-1.5 text-xs md:text-sm"
                @click="openCharacterDialog(character, index)"
              >
                <span>编辑角色</span>
                <svg class="w-3 h-3 md:w-4 md:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 角色弹窗 -->
    <character-dialog
      v-model="showCharacterDialog"
      :character="currentCharacter"
      :attributes="dialogAttributes"
      :is-edit="!!currentCharacter"
      @remove-attribute="removeAttribute"
      @cancel="handleDialogCancel"
      @confirm="handleDialogConfirm"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import CharacterDialog from '@/components/CharacterDialog.vue'
import { characterAPI } from '@/api/character'
import { message, Modal } from 'ant-design-vue'

const props = defineProps({
  characters: {
    type: Array,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:characters'])

// 本地状态
const localCharacters = ref([])
const showCharacterDialog = ref(false)
const currentCharacter = ref(null)
const currentCharacterIndex = ref(-1)
const dialogAttributes = ref([])
const characterChanges = ref({
  added: [],
  updated: [],
  deleted: []
})

// 监听角色列表变化
watch(() => props.characters, (newVal) => {
  // 使用 JSON 解析/序列化进行深拷贝，避免引用关系
  localCharacters.value = JSON.parse(JSON.stringify(newVal))
  
  // 只有在初始加载时重置变更记录，避免在编辑过程中重置
  if (characterChanges.value.added.length === 0 && 
      characterChanges.value.updated.length === 0 && 
      characterChanges.value.deleted.length === 0) {
    characterChanges.value = {
      added: [],
      updated: [],
      deleted: []
    }
  }
}, { deep: true, immediate: true })

// 解析描述字符串为属性数组
const parseDescription = (description) => {
  if (!description) {
    return []
  }
  
  try {
    const parsed = JSON.parse(description)
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.error('解析角色描述失败:', error)
    return []
  }
}

// 打开角色弹窗
const openCharacterDialog = (character = null, index = -1) => {
  // 如果是编辑模式，创建一个深拷贝以避免直接修改原始对象
  currentCharacter.value = character ? JSON.parse(JSON.stringify(character)) : null
  currentCharacterIndex.value = index
  
  // 解析描述字符串为属性数组
  dialogAttributes.value = character 
    ? parseDescription(character.description) 
    : [
        { key: '性格', value: '' },
        { key: '背景', value: '' }
      ]
      
  showCharacterDialog.value = true
}

// 删除属性 - 保留此方法用于向后兼容
const removeAttribute = (index) => {
  dialogAttributes.value.splice(index, 1)
}

// 删除角色
const removeCharacter = async (index) => {
  try {
    await Modal.confirm({
      title: '提示',
      content: '确定要删除这个角色吗？',
      okText: '确定',
      cancelText: '取消'
    })
    
    const character = localCharacters.value[index]
    
    // 如果角色有ID，记录到删除列表中
    if (character.characterId) {
      characterChanges.value.deleted.push(character.characterId)
      
      // 如果该角色也在更新列表中，需要从更新列表中移除
      const updateIndex = characterChanges.value.updated.findIndex(c => c.characterId === character.characterId)
      if (updateIndex !== -1) {
        characterChanges.value.updated.splice(updateIndex, 1)
      }
    } else {
      // 如果角色没有ID，可能是本地添加的角色，需要从添加列表中移除
      const addedIndex = characterChanges.value.added.findIndex(c => c.name === character.name)
      if (addedIndex !== -1) {
        characterChanges.value.added.splice(addedIndex, 1)
      }
    }
    
    // 从本地列表中移除
    localCharacters.value.splice(index, 1)
    
    // 手动更新父组件的数据
    emit('update:characters', JSON.parse(JSON.stringify(localCharacters.value)))
    
    message.success('角色已删除')
  } catch (error) {
    // 用户取消删除
    if (error !== 'cancel' && error?.toString() !== '[object Error]') {
      console.error('删除角色失败:', error)
      message.error('删除角色失败')
    }
  }
}

// 处理弹窗取消
const handleDialogCancel = () => {
  currentCharacter.value = null
  currentCharacterIndex.value = -1
  dialogAttributes.value = []
}

// 处理弹窗确认
const handleDialogConfirm = (character) => {
  if (currentCharacter.value) {
    // 编辑模式
    if (currentCharacterIndex.value !== -1) {
      const originalCharacter = localCharacters.value[currentCharacterIndex.value];
      
      // 更新本地数据
      localCharacters.value[currentCharacterIndex.value] = character
      
      // 如果角色有ID，记录到更新列表中
      if (character.characterId) {
        // 检查是否已经在更新列表中
        const existingIndex = characterChanges.value.updated.findIndex(c => c.characterId === character.characterId)
        if (existingIndex !== -1) {
          // 更新现有记录
          characterChanges.value.updated[existingIndex] = JSON.parse(JSON.stringify(character))
        } else {
          // 添加新记录
          characterChanges.value.updated.push(JSON.parse(JSON.stringify(character)))
        }
      } else if (originalCharacter && !originalCharacter.characterId) {
        // 如果是编辑模式但角色没有ID，可能是本地添加的角色
        
        // 查找是否已经在添加列表中
        const addedIndex = characterChanges.value.added.findIndex(c => {
          // 尝试通过名称匹配，因为没有ID
          return c.name === originalCharacter.name;
        });
        
        if (addedIndex !== -1) {
          // 更新添加列表中的角色
          characterChanges.value.added[addedIndex] = JSON.parse(JSON.stringify(character));
        } else {
          // 如果找不到，添加到添加列表
          characterChanges.value.added.push(JSON.parse(JSON.stringify(character)));
        }
      }
    }
  } else {
    // 添加模式
    localCharacters.value.push(character)
    
    // 记录到新增列表中
    characterChanges.value.added.push(JSON.parse(JSON.stringify(character)))
  }
  
  // 手动更新父组件的数据
  emit('update:characters', JSON.parse(JSON.stringify(localCharacters.value)))
  
  showCharacterDialog.value = false
  handleDialogCancel()
}

// 保存所有角色变更
const saveCharacterChanges = async (novelId) => {
  try {
    // 如果没有任何变更，直接返回
    if (characterChanges.value.added.length === 0 && 
        characterChanges.value.updated.length === 0 && 
        characterChanges.value.deleted.length === 0) {
      return true
    }
    
    // 处理新增角色
    for (const character of characterChanges.value.added) {
      try {
        await characterAPI.create({
          novelId,
          name: character.name,
          description: character.description
        })
      } catch (error) {
        console.error('创建角色失败:', error)
        throw error
      }
    }
    
    // 处理更新角色
    for (const character of characterChanges.value.updated) {
      try {
        await characterAPI.update({
          characterId: character.characterId,
          name: character.name,
          description: character.description
        })
      } catch (error) {
        console.error('更新角色失败:', error)
        throw error
      }
    }
    
    // 处理删除角色
    for (const characterId of characterChanges.value.deleted) {
      try {
        await characterAPI.delete({ characterId })
      } catch (error) {
        console.error('删除角色失败:', error)
        throw error
      }
    }
    
    // 重置变更记录
    characterChanges.value = {
      added: [],
      updated: [],
      deleted: []
    }
    
    return true
  } catch (error) {
    console.error('保存角色变更失败:', error)
    throw error
  }
}

// 暴露方法给父组件
defineExpose({
  saveCharacterChanges
})
</script>

<style scoped>
/* 自定义滚动条样式 */
.custom-scrollbar {
  scrollbar-width: thin;
  scrollbar-color: rgba(156, 163, 175, 0.5) transparent;
  scrollbar-gutter: stable;
}

.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: rgba(156, 163, 175, 0.5);
  border-radius: 3px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background-color: rgba(156, 163, 175, 0.7);
}

/* 添加多行文本截断 */
.line-clamp-1 {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style> 