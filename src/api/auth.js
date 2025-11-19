import { http } from '@/utils/request'

export const authAPI = {
  /**
   * 用户登录
   * @param {Object} formData 登录表单数据
   * @returns {Promise}
   */
  login(formData) {
    return http.post('/api/auth/login', formData)
  },

  /**
   * 用户注册
   * @param {Object} formData 注册表单数据
   * @returns {Promise}
   */
  register(formData) {
    return http.post('/api/auth/register', formData)
  },

  /**
   * 获取用户信息
   * @returns {Promise}
   */
  getInfo() {
    return http.get('/api/auth/getinfo')
  },
  
  /**
   * 发送注册验证码
   * @param {String} email 用户邮箱
   * @returns {Promise}
   */
  sendCode(email) {
    return http.get(`/api/auth/sendCode?email=${encodeURIComponent(email)}`)
  },
  
  /**
   * 发送登录验证码
   * @param {String} email 用户邮箱
   * @returns {Promise}
   */
  sendLoginCode(email) {
    return http.get(`/api/auth/sendLoginCode?email=${encodeURIComponent(email)}`)
  },
  
  /**
   * 更新用户引导状态并提交问卷内容
   * @param {Number} seenGuide 是否已查看引导(0-未查看, 1-已查看)
   * @param {Object} surveyData 问卷数据
   * @returns {Promise}
   */
  updateSeenGuide(seenGuide, surveyData) {
    return http.post(`/api/auth/updateSeenGuide?seenGuide=${seenGuide}`, surveyData)
  }
} 