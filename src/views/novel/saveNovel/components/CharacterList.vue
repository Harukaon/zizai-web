<template>
  <div class="flex flex-col h-full">
    <!-- 固定的头部 -->
    <div class="flex justify-between items-center py-2 md:py-4 bg-white dark:bg-gray-900">
      <h3 class="text-lg md:text-xl font-medium bg-gradient-to-r from-gray-900 to-gray-700 dark:from-gray-200 dark:to-gray-400 bg-clip-text text-transparent">角色设定</h3>
      <button
        class="px-3 py-1.5 md:px-5 md:py-2.5 text-white bg-gradient-to-r from-gray-900 to-gray-800 dark:from-gray-600 dark:to-gray-500 rounded-xl hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex items-center gap-1 md:gap-2 text-sm md:text-base"
        @click="openCharacterDialog()"
      >
        <svg class="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 4.5v15m7.5-7.5h-15" />
        </svg>
        <span>添加角色</span>
      </button>
    </div>

    <!-- 可滚动的角色列表区域 -->
    <div class="flex-1 overflow-y-auto custom-scrollbar pt-2 md:pt-4">
      <div class="space-y-3 md:space-y-4 pb-2 md:pb-4">
        <div
          v-for="(character, index) in localCharacters"
          :key="index"
          class="group relative bg-white dark:bg-gray-800 rounded-xl md:rounded-2xl border border-gray-100 dark:border-gray-700 hover:border-gray-200 dark:hover:border-gray-600 shadow-sm hover:shadow-lg transition-all duration-300 h-[150px] md:h-[180px] p-3 md:p-6"
        >
          <!-- 角色名称区域 -->
          <div class="flex justify-between items-start">
            <div class="flex items-center gap-2 md:gap-3">
              <div class="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl bg-gradient-to-br from-purple-100 to-blue-50 dark:from-purple-900 dark:to-blue-900 flex items-center justify-center text-gray-700 dark:text-gray-200 font-medium text-base md:text-lg shrink-0">
                {{ character.name.charAt(0) }}
              </div>
              <h4 class="text-base md:text-xl font-medium bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-300 bg-clip-text text-transparent truncate">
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

          <!-- 查看详情按钮 -->
          <div class="absolute inset-x-3 md:inset-x-6 bottom-3 md:bottom-6 flex justify-end">
            <button
              class="opacity-0 group-hover:opacity-100 px-3 py-1 md:px-4 md:py-1.5 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-all duration-200 flex items-center gap-1 md:gap-1.5 text-xs md:text-sm"
              @click="openCharacterDialog(character, index)"
            >
              <span>编辑角色</span>
              <svg class="w-3 h-3 md:w-4 md:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>

        <!-- 空状态 -->
        <div
          v-if="localCharacters.length === 0"
          class="py-10 md:py-16 text-center bg-gradient-to-br from-gray-50 to-white dark:from-gray-800 dark:to-gray-750 rounded-xl md:rounded-2xl border border-dashed border-gray-200 dark:border-gray-700 group hover:border-gray-300 dark:hover:border-gray-600 transition-all duration-300"
        >
          <div class="w-12 h-12 md:w-16 md:h-16 mx-auto mb-3 md:mb-4 rounded-xl md:rounded-2xl bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900 dark:to-blue-900 flex items-center justify-center">
            <svg class="w-6 h-6 md:w-8 md:h-8 text-gray-400 dark:text-gray-500 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          </div>
          <p class="text-xs md:text-sm text-gray-400 dark:text-gray-500 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors duration-200">暂无角色，请添加角色</p>
        </div>
      </div>
    </div>

    <!-- 角色弹窗 -->
    <CharacterDialog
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

const props = defineProps({
  characters: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['update:characters'])

const localCharacters = ref([...props.characters])
const showCharacterDialog = ref(false)
const currentCharacter = ref(null)
const currentCharacterIndex = ref(-1)
const dialogAttributes = ref([])

// 监听角色列表变化
watch(localCharacters, (newVal) => {
  emit('update:characters', newVal)
}, { deep: true })

// 解析描述字符串为属性数组
const parseDescription = (description) => {
  try {
    return JSON.parse(description)
  } catch {
    return []
  }
}

// 打开角色弹窗
const openCharacterDialog = (character = null, index = -1) => {
  currentCharacter.value = character
  currentCharacterIndex.value = index
  dialogAttributes.value = character ? parseDescription(character.description) : [
    { key: '性格', value: '' },
    { key: '背景', value: '' }
  ]
  showCharacterDialog.value = true
}

// 删除属性
const removeAttribute = (index) => {
  dialogAttributes.value.splice(index, 1)
}

// 删除角色
const removeCharacter = (index) => {
  localCharacters.value.splice(index, 1)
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
    // 编辑模式 - 使用保存的索引
    if (currentCharacterIndex.value !== -1) {
      localCharacters.value[currentCharacterIndex.value] = character
    }
  } else {
    // 添加模式
    localCharacters.value.push(character)
  }
  showCharacterDialog.value = false
  handleDialogCancel()
}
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

/* 渐变文字效果 */
.bg-clip-text {
  -webkit-background-clip: text;
  background-clip: text;
}
</style>
