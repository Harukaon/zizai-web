import { http } from '@/utils/request'

export const novelAPI = {
  /**
   * 获取小说类型列表
   * @returns {Promise} 返回小说类型列表
   */
  getTypes() {
    return http.get('/api/novel/types')
  },

  /**
   * 获取小说列表
   * @param {Object} params 查询参数
   * @param {number} params.pageNum 页码
   * @param {number} params.pageSize 每页数量
   * @returns {Promise}
   */
  getList(params) {
    return http.get('/api/novel/list', { params })
  },

  /**
   * 创建小说
   * @param {Object} data 小说信息
   * @param {string} data.title 小说标题
   * @param {string} data.description 小说简介
   * @param {number} data.type 小说类型 (1:言情 2:玄幻 3:都市 4:科幻)
   * @returns {Promise}
   */
  create(data) {
    return http.post('/api/novel/create', data)
  },

  /**
   * 修改小说信息
   * @param {Object} data 小说信息
   * @param {string} data.novelId 小说ID
   * @param {string} data.title 小说标题
   * @param {string} data.description 小说简介
   * @param {number} data.type 小说类型
   * @returns {Promise}
   */
  update(data) {
    return http.post('/api/novel/update', data)
  },

  /**
   * 删除小说
   * @param {Object} data 请求参数
   * @param {string} data.novelId 小说ID
   * @returns {Promise}
   */
  delete(data) {
    return http.post('/api/novel/delete', data)
  },

  /**
   * 获取小说详情
   * @param {string} novelId 小说ID
   * @returns {Promise}
   */
  getDetail(novelId) {
    return http.get('/api/novel/detail', { params: { novelId } })
  },
  
  /**
   * 导出小说
   * @param {string} novelId 小说ID
   * @returns {Promise} 返回文件下载流
   */
  export(novelId) {
    return http.get(`/api/novel/export`, {
      params: { novelId },
      responseType: 'blob',
      timeout: 30000,
      headers: {
        'Accept': 'application/octet-stream'
      }
    })
  },

  /**
   * 创建或获取小说预览链接
   * @param {Object} data 请求参数
   * @param {string} data.novelId 小说ID
   * @returns {Promise} 返回预览链接信息
   */
  createPreviewLink(data) {
    return http.post('/api/novel/preview/create', data)
  },

  /**
   * 更新小说预览链接状态
   * @param {Object} data 请求参数
   * @param {string} data.novelId 小说ID
   * @param {number} data.enabled 是否启用预览(0:禁用 1:启用)
   * @returns {Promise}
   */
  updatePreviewStatus(data) {
    return http.post('/api/novel/preview/update', data)
  },

  /**
   * 获取小说预览链接信息
   * @param {string} novelId 小说ID
   * @returns {Promise}
   */
  getPreviewInfo(novelId) {
    return http.get('/api/novel/preview/info', { params: { novelId } })
  },

  /**
   * 访问小说预览内容
   * @param {string} accessHash 访问哈希
   * @param {number} pageNum 页码，从1开始
   * @param {number} pageSize 每页章节数量
   * @returns {Promise}
   */
  previewNovel(accessHash, pageNum = 1, pageSize = 3) {
    return http.get(`/api/novel/preview/${accessHash}`, {
      params: { pageNum, pageSize }
    })
  }
}