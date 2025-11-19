<template>
  <div class="absolute right-4 top-20">
    <div class="relative group">
      <button class="w-10 h-10 rounded-full bg-blue-500 hover:bg-blue-600
                    flex items-center justify-center text-white shadow-lg">
        <span class="text-sm">角色</span>
      </button>

      <!-- 浮动窗口 -->
      <div class="absolute right-0 top-12 w-64 bg-white dark:bg-gray-800
                  rounded-lg shadow-xl border border-gray-100 dark:border-gray-700
                  z-40 opacity-0 invisible group-hover:opacity-100 group-hover:visible
                  transition-all duration-200">
        <div class="p-3 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
          <h3 class="text-sm font-medium text-gray-900 dark:text-gray-100">角色列表</h3>
          <button @click="handleAdd"
                  class="text-xs text-blue-500 hover:text-blue-600">
            添加角色
          </button>
        </div>
        <div class="p-2 max-h-64 overflow-y-auto">
          <div v-if="loading" class="flex justify-center py-4">
            <div class="text-sm text-gray-500">加载中...</div>
          </div>
          <div v-else-if="characters.length === 0" class="text-center py-4">
            <div class="text-sm text-gray-500">暂无角色</div>
          </div>
          <div v-else class="space-y-1">
            <div v-for="character in characters"
                 :key="character.characterId"
                 @click="handleView(character)"
                 class="px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-700/50
                        rounded cursor-pointer text-sm text-gray-900 dark:text-gray-100">
              {{ character.name }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 角色详情对话框 -->
    <CharacterDialog
      v-model="dialogVisible"
      :character="currentCharacter"
      :attributes="characterAttributes"
      @confirm="handleConfirm"
      @cancel="handleCancel"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import CharacterDialog from '@/components/CharacterDialog.vue'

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

const emit = defineEmits(['add', 'update'])

const dialogVisible = ref(false)
const currentCharacter = ref(null)

// 查看角色详情
const handleView = (character) => {
  currentCharacter.value = character
  dialogVisible.value = true
}

// 添加角色
const handleAdd = () => {
  currentCharacter.value = null
  dialogVisible.value = true
}

// 保存角色后的回调
const handleSaved = (character) => {
  if (currentCharacter.value?.characterId) {
    // 有 characterId 说明是编辑现有角色
    emit('update', {
      ...character,
      characterId: currentCharacter.value.characterId
    })
  } else {
    // 没有 characterId 说明是新建角色
    emit('add', character)
  }
}
</script>
