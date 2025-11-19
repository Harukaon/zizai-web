import { http } from '@/utils/request'

export const characterAPI = {
  /**
   * 创建角色
   * @param {Object} data 角色信息
   * @param {string} data.novelId 小说ID
   * @param {string} data.name 角色名称
   * @param {string} data.description 角色描述
   * @returns {Promise}
   */
  create(data) {
    return http.post('/api/novel/character/create', data)
  },

  /**
   * 使用自然语言创建角色
   * @param {Object} data 请求参数
   * @param {string} data.novelId 小说ID
   * @param {string} data.input 自然语言输入
   * @returns {Promise}
   */
  createByInput(data) {
    return http.post('/api/novel/character/create-by-input', data)
  },

  /**
   * 获取角色列表
   * @param {string} novelId 小说ID
   * @returns {Promise}
   */
  getList(novelId) {
    return http.get('/api/novel/character/list', { params: { novelId } })
  },

  /**
   * 修改角色信息
   * @param {Object} data 角色信息
   * @param {string} data.characterId 角色ID
   * @param {string} data.name 角色名称
   * @param {string} data.description 角色描述
   * @returns {Promise}
   */
  update(data) {
    return http.post('/api/novel/character/update', data)
  },

  /**
   * 删除角色
   * @param {Object} data 请求参数
   * @param {string} data.characterId 角色ID
   * @returns {Promise}
   */
  delete(data) {
    return http.post('/api/novel/character/delete', data)
  }
} 