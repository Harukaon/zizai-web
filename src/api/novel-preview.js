import { http } from '@/utils/request'

/**
 * 小说预览API模块
 */
export const novelPreviewAPI = {
  /**
   * 创建或获取小说预览链接
   * @param {Object} data 请求参数
   * @param {string} data.novelId 小说ID
   * @returns {Promise} 返回预览链接信息
   */
  create(data) {
    return http.post('/api/novel/preview/create', data)
  },

  /**
   * 更新小说预览链接状态
   * @param {Object} data 请求参数
   * @param {string} data.novelId 小说ID
   * @param {number} data.enabled 是否启用(0:未启用 1:已启用)
   * @returns {Promise} 返回操作结果
   */
  update(data) {
    return http.post('/api/novel/preview/update', data)
  },

  /**
   * 获取小说预览链接信息
   * @param {string} novelId 小说ID
   * @returns {Promise} 返回预览链接信息
   */
  getInfo(novelId) {
    return http.get('/api/novel/preview/info', { params: { novelId } })
  },

  /**
   * 构建预览访问URL
   * @param {string} accessHash 访问哈希
   * @param {number} [page=1] 页码，默认1
   * @returns {string} 预览访问URL
   */
  buildPreviewUrl(accessHash, page = 1) {
    return `${window.location.origin}/preview/${accessHash}/${page}`;
  },

  /**
   * 访问小说预览 (浏览器直接访问预览页面时的后端API)
   * @param {string} accessHash 访问哈希
   * @param {Object} params 参数
   * @param {number} [params.pageNum=1] 页码，默认1
   * @param {number} [params.pageSize=1] 每页章节数，默认1
   * @returns {Promise} 返回小说预览内容
   */
  preview(accessHash, params = { pageNum: 1, pageSize: 1 }) {
    return http.get(`/api/novel/preview/${accessHash}`, { params })
  }
} 