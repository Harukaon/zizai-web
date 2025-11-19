import { http } from '@/utils/request'

export const outlineAPI = {
  /**
   * 保存小说大纲
   * @param {Object} data 大纲信息
   * @param {string} data.novelId 小说ID
   * @param {string} data.content 大纲内容
   * @returns {Promise}
   */
  save(data) {
    return http.post('/api/novel/outline/save', data)
  },

  /**
   * 获取小说大纲
   * @param {string} novelId 小说ID
   * @returns {Promise}
   */
  getDetail(novelId) {
    return http.get('/api/novel/outline/detail', { params: { novelId } })
  }
} 