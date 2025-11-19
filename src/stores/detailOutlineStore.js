import { defineStore } from 'pinia'
import { ref, computed, readonly } from 'vue'
import { detailOutlineAPI } from '@/api/detailOutline'
import { outlineAPI } from '@/api/outline'
import { message } from 'ant-design-vue'

export const useDetailOutlineStore = defineStore('detailOutline', () => {
  // ========== 基础状态 ==========
  const currentNovelId = ref(null)                    // 当前小说ID
  const isInOutlineWorkspace = ref(false)             // 是否在细纲工作台界面
  
  // ========== 细纲数据 ==========
  const detailOutlineList = ref([])                   // 细纲列表
  const currentSelectedOutline = ref(null)            // 当前选中的细纲项
  const currentEditingContent = ref('')               // 当前编辑器中的内容
  const originalContent = ref('')                     // 原始内容（用于判断是否有修改）
  
  // ========== 操作状态 ==========
  const loading = ref(false)                          // 列表加载状态
  const saving = ref(false)                           // 保存状态
  const deleting = ref(false)                         // 删除状态
  const autoSaveStatus = ref('')                      // 自动保存状态提示
  const editorRefreshTrigger = ref(0)                 // 编辑器刷新触发器
  
  // ========== 排序 ==========
  
  // ========== 计算属性 ==========
  
  // 按类型分组的细纲树形数据结构
  const outlineTreeData = computed(() => {
    if (!detailOutlineList.value || detailOutlineList.value.length === 0) {
      
      return []
    }
    
    const typeMap = new Map()
    
    // 按outlineType分组
    detailOutlineList.value.forEach(item => {
      const type = item.outlineType
      if (!typeMap.has(type)) {
        typeMap.set(type, {
          type,
          label: type,
          children: [],
          icon: getTypeIcon(type)
        })
      }
      typeMap.get(type).children.push(item)
    })
    
    // 对每个分组内的子项按sortOrder排序
    typeMap.forEach(group => {
      group.children.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
    })
    
    // 转换为数组并按类型名称排序
    const result = Array.from(typeMap.values()).sort((a, b) => a.label.localeCompare(b.label))
    return result
  })
  
  
  // 当前内容是否有修改
  const hasContentChanged = computed(() => {
    return currentEditingContent.value !== originalContent.value
  })
  
  // 当前编辑内容的字数
  const contentWordCount = computed(() => {
    return currentEditingContent.value.length
  })
  
  // 是否超过字数限制
  const isOverWordLimit = computed(() => {
    return contentWordCount.value > 6000
  })
  
  // ========== 工具方法 ==========
  
  // 根据类型获取图标
  const getTypeIcon = (type) => {
    // 所有类型分组统一使用文件夹图标
    return 'tabler:folder'
  }
  
  // ========== API 调用方法 ==========
  
  // 获取细纲列表
  const fetchDetailOutlineList = async (novelId, outlineType = '') => {
    if (!novelId) return
    
    try {
      loading.value = true
      // 只获取普通详纲列表，不包含AI记忆大纲
      const res = await detailOutlineAPI.getList({
        novelId,
        outlineType
      })
      
      if (res.code === 200) {
        detailOutlineList.value = res.data || []
        currentNovelId.value = novelId
      } else {
        console.error('获取细纲列表失败:', res)
        message.error(res.msg || '获取细纲列表失败')
      }
    } catch (error) {
      console.error('获取细纲列表失败:', error)
      message.error('获取细纲列表失败')
    } finally {
      loading.value = false
    }
  }
  
  // 获取AI记忆大纲内容
  const fetchOutlineContent = async (novelId) => {
    if (!novelId) return ''
    
    try {
      const res = await outlineAPI.getDetail(novelId)
      
      if (res.code === 200) {
        return res.data?.content || ''
      } else {
        console.error('获取AI记忆大纲失败:', res)
        return ''
      }
    } catch (error) {
      console.error('获取AI记忆大纲失败:', error)
      return ''
    }
  }
  
  // 获取细纲详情
  const fetchDetailOutlineDetail = async (detailOutlineId) => {
    if (!detailOutlineId) return null
    
    try {
      const res = await detailOutlineAPI.getDetail(detailOutlineId)
      
      if (res.code === 200) {
        return res.data
      } else {
        message.error(res.msg || '获取细纲详情失败')
        return null
      }
    } catch (error) {
      console.error('获取细纲详情失败:', error)
      message.error('获取细纲详情失败')
      return null
    }
  }
  
  // 保存细纲
  const saveDetailOutline = async (data) => {
    // 特判：如果是AI记忆大纲，调用大纲API
    if (data.detailOutlineId === 'outline') {
      // AI记忆大纲也需要检查字数限制
      if (data.content && data.content.length > 6000) {
        message.error('大纲内容不能超过6000字')
        return false
      }
      
      try {
        saving.value = true
        autoSaveStatus.value = '保存中...'
        
        const res = await outlineAPI.save({
          novelId: data.novelId,
          content: data.content || ''
        })
        
        if (res.code === 200) {
          autoSaveStatus.value = '已保存'
          originalContent.value = data.content || ''
          message.success('大纲保存成功')
          return true
        } else {
          autoSaveStatus.value = '保存失败'
          message.error(res.msg || '大纲保存失败')
          return false
        }
      } catch (error) {
        console.error('保存大纲失败:', error)
        autoSaveStatus.value = '保存失败'
        message.error('保存大纲失败')
        return false
      } finally {
        saving.value = false
        setTimeout(() => {
          autoSaveStatus.value = ''
        }, 2000)
      }
    }
    
    // 普通细纲保存逻辑
    if (!data.novelId || !data.outlineType || !data.title) {
      message.error('请填写必要信息')
      return false
    }
    
    if (data.content && data.content.length > 6000) {
      message.error('内容不能超过6000字')
      return false
    }
    
    try {
      saving.value = true
      autoSaveStatus.value = '保存中...'
      
      const res = await detailOutlineAPI.save(data)
      
      if (res.code === 200) {
        autoSaveStatus.value = '已保存'
        
        // 更新原始内容，标记为已保存状态
        originalContent.value = data.content || ''
        
        // 刷新列表
        await fetchDetailOutlineList(currentNovelId.value)
        
        // 如果是新增，更新当前选中项
        if (!data.detailOutlineId) {
          // 找到新创建的项（通常是列表中最新的）
          const newItem = detailOutlineList.value.find(item => 
            item.title === data.title && item.outlineType === data.outlineType
          )
          if (newItem) {
            selectOutlineItem(newItem)
          }
        }
        
        return true
      } else {
        autoSaveStatus.value = ''
        message.error(res.msg || '保存失败')
        return false
      }
    } catch (error) {
      console.error('保存细纲失败:', error)
      autoSaveStatus.value = ''
      message.error('保存失败')
      return false
    } finally {
      saving.value = false
      // 3秒后清除保存状态提示
      setTimeout(() => {
        if (autoSaveStatus.value === '已保存') {
          autoSaveStatus.value = ''
        }
      }, 3000)
    }
  }
  
  // 删除细纲
  const deleteDetailOutline = async (detailOutlineId) => {
    if (!detailOutlineId) return false
    
    try {
      deleting.value = true
      const res = await detailOutlineAPI.delete(detailOutlineId)
      
      if (res.code === 200) {
        message.success('删除成功')
        
        // 如果删除的是当前选中项，清空选中状态
        if (currentSelectedOutline.value && currentSelectedOutline.value.detailOutlineId === detailOutlineId) {
          clearSelection()
        }
        
        // 刷新列表
        await fetchDetailOutlineList(currentNovelId.value)
        return true
      } else {
        message.error(res.msg || '删除失败')
        return false
      }
    } catch (error) {
      console.error('删除细纲失败:', error)
      message.error('删除失败')
      return false
    } finally {
      deleting.value = false
    }
  }
  
  // 更新细纲排序
  const updateOutlineSort = async (detailOutlineId, sortOrder) => {
    try {
      const res = await detailOutlineAPI.updateSort(detailOutlineId, sortOrder)
      
      if (res.code === 200) {
        // 刷新列表
        await fetchDetailOutlineList(currentNovelId.value)
        return true
      } else {
        message.error(res.msg || '更新排序失败')
        return false
      }
    } catch (error) {
      console.error('更新排序失败:', error)
      message.error('更新排序失败')
      return false
    }
  }
  
  // 批量更新排序
  const updateBatchSort = async (sortUpdates) => {
    try {
      // 并发更新所有排序
      const promises = sortUpdates.map(({ detailOutlineId, sortOrder }) => 
        detailOutlineAPI.updateSort(detailOutlineId, sortOrder)
      )
      
      const results = await Promise.all(promises)
      const hasError = results.some(res => res.code !== 200)
      
      if (!hasError) {
        // 刷新列表
        await fetchDetailOutlineList(currentNovelId.value)
        return true
      } else {
        message.error('部分排序更新失败')
        return false
      }
    } catch (error) {
      console.error('批量更新排序失败:', error)
      message.error('排序更新失败')
      return false
    }
  }
  
  // ========== 状态管理方法 ==========
  
  // 进入细纲工作台
  const enterOutlineWorkspace = (novelId) => {
    // 如果已经在工作台模式且是同一小说，不重复处理
    if (isInOutlineWorkspace.value && novelId === currentNovelId.value) {
      return
    }
    
    isInOutlineWorkspace.value = true
    if (novelId && (novelId !== currentNovelId.value || detailOutlineList.value.length === 0)) {
      fetchDetailOutlineList(novelId)
    }
  }
  
  // 退出细纲工作台
  const exitOutlineWorkspace = () => {
    isInOutlineWorkspace.value = false
    clearSelection()
  }
  
  // 选中细纲项
  const selectOutlineItem = (outline) => {
    if (!outline) return
    
    currentSelectedOutline.value = outline
    currentEditingContent.value = outline.content || ''
    originalContent.value = outline.content || ''
    autoSaveStatus.value = ''
  }
  
  // 清空选中状态
  const clearSelection = () => {
    currentSelectedOutline.value = null
    currentEditingContent.value = ''
    originalContent.value = ''
    autoSaveStatus.value = ''
  }
  
  // 更新编辑内容
  const updateEditingContent = (content) => {
    currentEditingContent.value = content
    
    // 触发自动保存逻辑
    if (hasContentChanged.value) {
      autoSaveStatus.value = '有修改未保存'
    }
  }
  
  // 触发编辑器刷新（专门用于外部更新内容时）
  const triggerEditorRefresh = () => {
    editorRefreshTrigger.value += 1
  }
  
  
  // 清空所有状态
  const clearAllState = () => {
    currentNovelId.value = null
    isInOutlineWorkspace.value = false
    detailOutlineList.value = []
    currentSelectedOutline.value = null
    currentEditingContent.value = ''
    originalContent.value = ''
    autoSaveStatus.value = ''
    loading.value = false
    saving.value = false
    deleting.value = false
  }
  
  return {
    // 状态（可修改的）
    currentNovelId,
    isInOutlineWorkspace,
    detailOutlineList,
    currentSelectedOutline,
    currentEditingContent,
    originalContent,
    
    // 操作状态（可修改的）
    loading,
    saving,
    deleting,
    autoSaveStatus,
    editorRefreshTrigger,
    
    // 计算属性
    outlineTreeData,
    hasContentChanged,
    contentWordCount,
    isOverWordLimit,
    
    // 方法
    fetchDetailOutlineList,
    fetchOutlineContent,
    fetchDetailOutlineDetail,
    saveDetailOutline,
    deleteDetailOutline,
    updateOutlineSort,
    updateBatchSort,
    enterOutlineWorkspace,
    exitOutlineWorkspace,
    selectOutlineItem,
    clearSelection,
    updateEditingContent,
    triggerEditorRefresh,
    clearAllState,
    getTypeIcon
  }
})
