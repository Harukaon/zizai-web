import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { novelAPI } from '@/api/novel'

export const useNovelStore = defineStore('novel', () => {
  // 状态
  const novels = ref([])
  const total = ref(0)
  const loading = ref(false)
  const currentPage = ref(1)
  const pageSize = ref(10)
  const novelTypes = ref([])
  const lastUpdateTime = ref(Date.now())
  
  // getter
  const novelCount = computed(() => total.value)
  
  // 获取小说列表
  const fetchNovels = async () => {
    try {
      loading.value = true
      const res = await novelAPI.getList({
        pageNum: currentPage.value,
        pageSize: pageSize.value
      })
      
      if (res.data && res.data.records) {
        novels.value = res.data.records
        total.value = res.data.total
        lastUpdateTime.value = Date.now()
      } else {
        novels.value = []
        total.value = 0
      }
      return res.data
    } catch (error) {
      console.error('获取小说列表失败:', error)
      novels.value = []
      total.value = 0
      throw error
    } finally {
      loading.value = false
    }
  }
  
  // 获取小说类型
  const fetchNovelTypes = async () => {
    try {
      const res = await novelAPI.getTypes()
      if (res.data && Array.isArray(res.data)) {
        novelTypes.value = res.data.sort((a, b) => a.sortOrder - b.sortOrder)
      }
      return novelTypes.value
    } catch (error) {
      console.error('获取小说类型失败:', error)
      throw error
    }
  }
  
  // 强制刷新小说总数
  const refreshNovelCount = async () => {
    try {
      const res = await novelAPI.getList({
        pageNum: 1,
        pageSize: 1
      })
      
      if (res.data && res.data.total !== undefined) {
        total.value = res.data.total
        lastUpdateTime.value = Date.now()
      }
      return total.value
    } catch (error) {
      console.error('刷新小说总数失败:', error)
      throw error
    }
  }
  
  // 设置分页
  const setPage = (page) => {
    currentPage.value = page
  }
  
  // 设置每页显示数量
  const setPageSize = (size) => {
    pageSize.value = size
  }
  
  // 添加直接设置总数的方法（用于立即更新）
  const setTotal = (newTotal) => {
    if (newTotal !== total.value) {
      total.value = newTotal
      lastUpdateTime.value = Date.now()
    }
  }
  
  return {
    // 状态
    novels,
    total,
    loading,
    currentPage,
    pageSize,
    novelTypes,
    lastUpdateTime,
    
    // getter
    novelCount,
    
    // action
    fetchNovels,
    fetchNovelTypes,
    refreshNovelCount,
    setPage,
    setPageSize,
    setTotal,
  }
}) 