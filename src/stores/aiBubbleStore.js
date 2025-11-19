import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAIBubbleStore = defineStore('aiBubble', () => {
  // 控制气泡显示状态
  const isVisible = ref(false)
  // 气泡位置
  const position = ref({ x: 0, y: 0 })
  // 当前活跃的气泡ID
  const activeId = ref(null)

  // 显示气泡
  function showBubble(id) {
    // 如果已经有其他气泡显示，先将其关闭
    if (isVisible.value && activeId.value !== id) {
      // 触发一个自定义事件，通知之前的气泡关闭
      window.dispatchEvent(new CustomEvent('bubble-close', { 
        detail: { closedId: activeId.value }
      }))
    }
    
    // 显示新的气泡（保留当前位置）
    isVisible.value = true
    activeId.value = id
    return true
  }

  // 隐藏气泡
  function hideBubble(id) {
    // 只有当前活跃的气泡可以关闭自己
    if (activeId.value === id) {
      isVisible.value = false
      activeId.value = null
    }
  }

  // 更新气泡位置
  function updatePosition(x, y) {
    position.value = { x, y }
  }

  return {
    isVisible,
    position,
    activeId,
    showBubble,
    hideBubble,
    updatePosition
  }
}) 