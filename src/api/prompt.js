import { http } from '@/utils/request'

/**
 * 创建新提示词 (主+辅)
 * @param {object} data - 创建提示词所需的数据
 * @param {string} data.title - 主提示词标题
 * @param {string} data.main_prompt - 主提示词内容
 * @param {string} [data.description] - 描述
 * @param {boolean} [data.is_public] - 是否公开
 * @param {boolean} [data.is_anonymous] - 是否匿名
 * @param {Array<object>} [data.dynamic_prompts] - 动态提示词数组
 * @param {string} data.dynamic_prompts[].title - 动态提示词标题
 * @param {string} data.dynamic_prompts[].content - 动态提示词内容
 * @param {string} [data.dynamic_prompts[].description] - 动态提示词描述
 * @returns {Promise<any>}
 */
export function createMyPrompt(data) {
  return http({
    url: '/api/prompts/my/create',
    method: 'post',
    data
  })
}

/**
 * 获取我创建的提示词列表 (分页)
 * @param {object} params - 查询参数
 * @param {number} [params.pageNum=1] - 当前页码
 * @param {number} [params.pageSize=10] - 每页数量
 * @returns {Promise<any>}
 */
export function getMyPrompts(params) {
  return http({
    url: '/api/prompts/my/list',
    method: 'get',
    params
  })
}

/**
 * 为私有提示词添加动态提示词
 * @param {object} data - 添加动态提示词所需的数据
 * @param {number} data.promptId - 主提示词ID
 * @param {string} data.title - 动态提示词标题
 * @param {string} data.content - 动态提示词内容
 * @param {string} [data.description] - 描述
 * @returns {Promise<any>}
 */
export function createDynamicPrompt(data) {
  return http({
    url: '/api/prompts/dynamic/create',
    method: 'post',
    data
  })
}

/**
 * 获取提示词市场列表 (分页)
 * @param {object} params - 查询参数
 * @param {number} [params.current=1] - 当前页码
 * @param {number} [params.size=10] - 每页数量
 * @param {string} [params.keyword] - 搜索关键词
 * @param {string} [params.sortBy='newest'] - 排序方式
 * @param {string} [params.tag] - 标签关键词 (可选)
 * @returns {Promise<any>}
 */
export function getMarketPrompts(params) {
  return http({
    url: '/api/prompts/market/list',
    method: 'get',
    params
  });
} 

/**
 * 获取提示词市场详情
 */
export function getMarketPromptDetail(params) {
  return http({
    url: '/api/prompts/market/detail',
    method: 'get',
    params
  })
}

/**
 * 获取/购买提示词
 */
export function acquirePrompt(promptId) {
  return http({
    url: '/api/prompts/market/acquire',
    method: 'post',
    data: { promptId }
  })
}

/**
 * 评分提示词
 */
export function ratePrompt(promptId, score) {
  return http({
    url: '/api/prompts/market/rate',
    method: 'post',
    data: { promptId, score }
  })
}

/**
 * 编辑主提示词草稿  -> 整体编辑接口 (主+动态)
 * 对应后端 /api/prompts/my/edit
 */
export function editPrompt(data) {
  return http({
    url: '/api/prompts/my/edit',
    method: 'post',
    data
  })
}

/**
 * 提交主提示词审核 -> 与后端保持一致
 */
export function submitMainPromptReview(data) {
  return http({
    url: '/api/prompts/my/submit-review',
    method: 'post',
    data
  })
}

/**
 * 删除我的提示词
 * 后端要求 JSON body { promptId }
 */
export function deleteMyPrompt(promptId) {
  return http({
    url: '/api/prompts/my/delete',
    method: 'post',
    data: { promptId }
  })
}

/**
 * 二创提示词
 * 后端要求 JSON body { originalPromptId }
 */
export function forkPrompt(originalPromptId) {
  return http({
    url: '/api/prompts/my/fork',
    method: 'post',
    data: { originalPromptId }
  })
}

/**
 * 删除动态提示词
 * @param {object} data - { dynamicId, reason }
 * @returns
 */
export function deleteDynamicPrompt(data) {
  return http({
    url: '/api/prompts/dynamic/delete',
    method: 'post',
    data
  })
}

/**
 * 编辑动态提示词草稿
 * @param {object} data - { dynamicId, editContent }
 * @returns
 */
export function editDynamicPrompt(data) {
  return http({
    url: '/api/prompts/dynamic/edit',
    method: 'post',
    params: data
  })
}

/**
 * 提交动态提示词审核
 * @param {object} params
 * @returns
 */
export function submitDynamicPrompt(params) {
  return http({
    url: '/api/prompts/dynamic/submit',
    method: 'post',
    params
  })
}

/** 获取个人提示词详情 */
export function getMyPromptDetail(params) {
  return http({
    url: '/api/prompts/my/detail',
    method: 'get',
    params,
  })
} 

/**
 * 提交提示词进行审核
 * @param {object} data - { promptId }
 */
export function submitPromptForReview(data) {
  return http({
    url: '/api/prompts/submit-review',
    method: 'post',
    data
  });
}

/**
 * 获取我的审核记录
 * @param {object} params - { page, size }
 */
export function getMyReviews(params) {
  return http({
    url: '/api/reviews/my',
    method: 'get',
    params
  });
} 

/**
 * 获取当前用户可用的提示词简要列表 (id + title)
 * @returns {Promise}
 */
export function getMyPromptBriefs() {
  return http({
    url: '/api/prompts/my/brief-list',
    method: 'get'
  })
} 