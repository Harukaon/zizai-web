import { computed } from 'vue'

/**
 * 菜单搜索功能组件
 * 用于过滤和搜索菜单项
 */
export function useMenuSearch(options = {}) {
  const {
    dynamicMenuData,
    currentMention,
    menuPath,
    searchAllMenuItems
  } = options
  
  // 过滤菜单项的计算属性
  const filteredMenuItems = computed(() => {
    // 如果有搜索词，进行全局搜索
    if (currentMention.value) {
      const searchText = currentMention.value.toLowerCase()
      return searchAllMenuItems(dynamicMenuData.value, searchText)
    }
    
    // 如果没有搜索词，显示当前层级的菜单项
    let items = dynamicMenuData.value
    for (const path of menuPath.value) {
      const parentItem = items.find(item => item.id === path.id)
      if (parentItem && parentItem.children) {
        items = parentItem.children
      }
    }
    
    return items
  })
  
  return {
    filteredMenuItems
  }
}
