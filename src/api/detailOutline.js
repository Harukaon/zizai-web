import { http as request } from '@/utils/request'

export const detailOutlineAPI = {
  
  /**
   * 保存细纲 - 创建新细纲或更新已有细纲
   * @param {Object} data - 细纲数据
   * @param {number|null} data.detailOutlineId - 细纲ID（更新时传入，新增时为null）
   * @param {string} data.novelId - 小说ID（必填）
   * @param {string} data.outlineType - 细纲类型（必填，用户自定义中文分类）
   * @param {string} data.title - 细纲标题（必填）
   * @param {string} data.content - 细纲内容（可选，最大6000字）
   * @param {number} data.sortOrder - 排序序号（可选，默认0）
   * @returns {Promise}
   */
  save: (data) => {
    return request({
      url: '/api/novel/detail-outline/save',
      method: 'POST',
      data
    })
  },

  /**
   * 获取细纲列表
   * @param {Object} params - 查询参数
   * @param {string} params.novelId - 小说ID（必填）
   * @param {string} [params.outlineType] - 细纲类型（可选，不传则返回所有类型）
   * @returns {Promise}
   */
  getList: (params) => {
    return request({
      url: '/api/novel/detail-outline/list',
      method: 'GET',
      params
    })
  },

  /**
   * 获取细纲详情
   * @param {number} detailOutlineId - 细纲ID
   * @returns {Promise}
   */
  getDetail: (detailOutlineId) => {
    return request({
      url: `/api/novel/detail-outline/detail/${detailOutlineId}`,
      method: 'GET'
    })
  },

  /**
   * 删除细纲
   * @param {number} detailOutlineId - 细纲ID
   * @returns {Promise}
   */
  delete: (detailOutlineId) => {
    return request({
      url: `/api/novel/detail-outline/${detailOutlineId}`,
      method: 'DELETE'
    })
  },

  /**
   * 更新细纲排序
   * @param {number} detailOutlineId - 细纲ID
   * @param {number} sortOrder - 新的排序序号
   * @returns {Promise}
   */
  updateSort: (detailOutlineId, sortOrder) => {
    return request({
      url: `/api/novel/detail-outline/${detailOutlineId}/sort`,
      method: 'PUT',
      params: { sortOrder }
    })
  }
}
