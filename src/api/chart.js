import { http } from '@/utils/request'

export const chartAPI = {
  // 获取图类型列表（用户接口，无需权限控制）
  getChartTypes() {
    return http.get('/api/novel/chart/chart-type/list')
  },

  // 创建图表
  createChart(novelId, chartTypeId) {
    return http.post('/api/novel/chart/create', {
      novelId: String(novelId),
      chartTypeId
    })
  },

  // 获取小说下图表列表
  getChartList(novelId) {
    return http.get('/api/novel/chart/list', { params: { novelId } })
  },

  // 获取图表详情
  getChartDetail(chartId) {
    return http.get(`/api/novel/chart/${chartId}`)
  },

  // 获取指定类型的图表详情(唯一)
  getChartDetailByType(novelId, chartTypeId) {
    return http.get('/api/novel/chart/detail-by-type', { params: { novelId: String(novelId), chartTypeId } })
  },

  /* ↓↓↓ 管理端图类型 CRUD，可在后台管理界面调用 ↓↓↓ */
  addChartType(data) {
    return http.post('/api/admin/chart-type/add', data)
  },
  updateChartType(data) {
    return http.post('/api/admin/chart-type/update', data)
  },
  deleteChartType(chartTypeId) {
    return http.post(`/api/admin/chart-type/delete/${chartTypeId}`)
  }
} 