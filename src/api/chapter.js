import { http } from '@/utils/request'

export const chapterAPI = {
  /**
   * 创建新章节
   * @param {Object} data 章节信息
   * @param {string} data.novelId 小说ID
   * @param {string} data.title 章节标题
   * @returns {Promise}
   */
  create(data) {
    return http.post('/api/novel/chapter/create', data)
  },

  /**
   * 获取章节列表
   * @param {Object} params 查询参数
   * @param {string} params.novelId 小说ID
   * @param {number} params.pageNum 页码
   * @param {number} params.pageSize 每页数量
   * @returns {Promise}
   */
  getList(params) {
    return http.get('/api/novel/chapter/list', { params })
  },

  /**
   * 获取章节详情
   * @param {Object} params 查询参数
   * @param {string} params.novelId 小说ID
   * @param {string} params.chapterId 章节ID
   * @returns {Promise}
   */
  getDetail(params) {
    return http.get('/api/novel/chapter/detail', { params })
  },

  /**
   * 保存章节内容
   * @param {Object} data 章节信息
   * @param {string} data.novelId 小说ID
   * @param {string} data.chapterId 章节ID
   * @param {string} data.content 章节内容
   * @returns {Promise}
   */
  save(data) {
    return http.post('/api/novel/chapter/save', data)
  },

  /**
   * 更新章节标题
   * @param {Object} data 章节信息
   * @param {string} data.novelId 小说ID
   * @param {string} data.chapterId 章节ID
   * @param {string} data.title 章节标题
   * @returns {Promise}
   */
  updateTitle(data) {
    return http.post('/api/novel/chapter/title/update', data)
  },

  /**
   * 删除章节
   * @param {Object} data 请求参数
   * @param {string} data.novelId 小说ID
   * @param {string} data.chapterId 章节ID
   * @returns {Promise}
   */
  delete(data) {
    return http.post('/api/novel/chapter/delete', data)
  },

  /**
   * 获取当前章节索引状态
   * @param {number} chapterId 章节ID
   * @returns {Promise} 返回章节索引状态
   */
  getIndexStatus(chapterId) {
    return http.get('/api/novel/index/status', { params: { chapterId } })
  },

  /**
   * 获取当前小说的所有章节索引状态
   * @param {Object} params 查询参数
   * @param {number} params.novelId 小说ID
   * @param {number} [params.pageNum=1] 页码
   * @param {number} [params.pageSize=10] 每页数量
   * @returns {Promise} 返回小说所有章节的索引状态
   */
  getNovelIndexStatus(params) {
    return http.get('/api/novel/index/novel-status', { params })
  },

  /**
   * 获取当前用户的所有章节索引状态
   * @param {Object} params 查询参数
   * @param {number} [params.pageNum=1] 页码
   * @param {number} [params.pageSize=10] 每页数量
   * @returns {Promise} 返回用户所有章节的索引状态
   */
  getUserIndexStatus(params = { pageNum: 1, pageSize: 10 }) {
    return http.get('/api/novel/index/user-status', { params })
  },
  
  /**
   * 提交章节索引生成
   * @param {Object} params 请求参数
   * @param {number} params.novelId 小说ID
   * @param {number} params.chapterId 章节ID
   * @returns {Promise} 返回提交结果
   */
  submitIndex(params) {
    return http.post('/api/novel/index/submit', null, { params })
  },

  /**
   * 接受章节草稿内容
   * @param {Object} data 请求参数
   * @param {string} data.novelId 小说ID
   * @param {string} data.chapterId 章节ID
   * @returns {Promise}
   */
  acceptDraft(data) {
    return http.post('/api/novel/chapter/draft/accept', data)
  },

  /**
   * 拒绝章节草稿内容
   * @param {Object} data 请求参数
   * @param {string} data.novelId 小说ID
   * @param {string} data.chapterId 章节ID
   * @returns {Promise}
   */
  rejectDraft(data) {
    return http.post('/api/novel/chapter/draft/reject', data)
  }
} 