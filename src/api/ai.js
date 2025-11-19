import { http } from '@/utils/request'
import axios from 'axios'
import { getCustomApiConfig } from '@/utils/apiConfig'

export const aiAPI = {
  /**
   * 使用AI生成小说的基本信息
   * @param {Object} data 请求参数
   * @param {string} data.style 风格
   * @param {string} data.extraRequirements 额外要求
   * @returns {Promise} 返回生成的小说信息
   */
  generateNovelInfo(data) {
    return http.post('/api/ai/novel/generate-info', data)
  },

  /**
   * 使用AI生成小说角色信息
   * @param {Object} data 请求参数
   * @param {string} data.style 风格
   * @param {string} data.extraRequirements 额外要求
   * @returns {Promise} 返回生成的角色信息，包含角色名和描述属性
   */
  generateRoleInfo(data) {
    return http.post('/api/ai/novel/generate-role-info', data)
  },

  
  /**
   * AI写作接口
   * @param {Object} data 请求参数
   * @param {number} data.groupId 对话组ID
   * @param {number} data.novelId 小说ID
   * @param {number} data.currentChapterId 当前正在编辑的章节ID
   * @param {Object} data.referenceIndices 参考索引
   * @param {Array<{novelId: number, chapterId: number}>} data.referenceIndices.chapterIndices 章节索引
   * @param {number[]} data.referenceIndices.roleIndices 角色索引
   * @param {string} data.content 当前章节内容
   * @param {string} [data.inspiration] 创作灵感
   * @param {number} [data.wordCount] 期望生成的字数
   * @param {Function} onProgress 进度回调函数，参数为当前累积的内容
   * @param {AbortController} [abortController] 用于中断请求的控制器
   * @returns {Promise} 返回AI生成的内容
   */
  async write(data, onProgress, abortController) {
    const token = localStorage.getItem('token')
    let responseContent = ''
    let idx = 0;
    let hasError = false;
    let errorType = null;

    // 使用传入的 AbortController 或创建一个新的
    const controller = abortController || new AbortController();

    // 【自定义 API 配置】从 localStorage 读取用户配置
    const customConfig = getCustomApiConfig()
    const requestData = { ...data }
    if (customConfig && customConfig.apiUrl) {
      requestData.customApiUrl = customConfig.apiUrl
    }
    if (customConfig && customConfig.apiKey) {
      requestData.customApiKey = customConfig.apiKey
    }

    await axios.post(
      `${import.meta.env.VITE_API_BASE_URL}/api/ai/novel/write`,
      requestData,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        signal: controller.signal,  // 添加 signal 以支持中断
        onDownloadProgress: (progressEvent) => {
          const chunk = progressEvent.event.target.responseText
          const lines = chunk.split('data:').filter(line => line.trim())
          let tmp_idx = 0;
          lines.forEach((line, lineIndex) => {
            try {
              const cleanedLine = line.trim()
              const parsedData = JSON.parse(cleanedLine)
              
              // 检查是否为新的标准错误消息格式 (isError 格式)
              if (parsedData.isError === true) {
                console.error(`【AI错误】AI生成错误: ${parsedData.errorMessage}`, {
                  fullError: parsedData.errorMessage,
                  hasPartialContent: !!parsedData.partialContent,
                  partialContentLength: parsedData.partialContent?.length || 0,
                  usage: parsedData.usage
                });
                hasError = true;
                errorType = parsedData.errorMessage;
                
                // 如果有部分生成的内容，使用它
                if (parsedData.partialContent && parsedData.partialContent !== "生成内容时遇到错误") {
                  responseContent = parsedData.partialContent;
                }
                
                if (onProgress) {
                  onProgress(responseContent, { 
                    error: parsedData.errorMessage,
                    partialContent: parsedData.partialContent,
                    usage: parsedData.usage
                  });
                }
                return;
              }
              
              // 检查是否为标准错误消息 (CONNECTION_CLOSED 格式)
              if (parsedData.errorType && parsedData.isErrorTermination === true) {
                console.error(`【AI错误】SSE推送错误: ${parsedData.errorType}`, {
                  errorType: parsedData.errorType,
                  isErrorTermination: parsedData.isErrorTermination
                });
                hasError = true;
                errorType = parsedData.errorType;
                
                // 通过回调通知调用者有错误
                if (onProgress) {
                  onProgress(responseContent, { error: parsedData.errorType });
                }
                return;
              }
              
              // 检查是否是超时错误消息 (timeout 格式)
              // 超时错误通常出现在 choices[0].delta.error 中
              if (parsedData.choices && 
                  parsedData.choices[0] && 
                  parsedData.choices[0].delta && 
                  parsedData.choices[0].delta.error) {
                console.error(`【AI错误】模型响应错误: ${parsedData.choices[0].delta.error}`, {
                  modelError: parsedData.choices[0].delta.error,
                  fullData: parsedData
                });
                hasError = true;
                errorType = parsedData.choices[0].delta.error;
                
                // 通过回调通知调用者有错误
                if (onProgress) {
                  onProgress(responseContent, { error: parsedData.choices[0].delta.error });
                }
                return;
              }
              
              // 检查是否有内容更新
              if (parsedData.content) {
                tmp_idx += parsedData.content.length;
                if (tmp_idx > idx) {
                  responseContent += parsedData.content;
                  idx = responseContent.length;
                  
                  if (onProgress) {
                    onProgress(responseContent);
                  }
                }
              } else if (parsedData.choices && 
                         parsedData.choices[0] && 
                         parsedData.choices[0].delta && 
                         parsedData.choices[0].delta.content) {
                // 处理 choices[0].delta.content 格式的响应
                const content = parsedData.choices[0].delta.content;
                responseContent += content;
                
                if (onProgress) {
                  onProgress(responseContent);
                }
              }
            } catch (e) {
              console.error('【AI错误】解析响应数据失败:', e, "原始行数据:", line.substring(0, 100));
            }
          });
        }
      }
    ).catch(error => {
   
      // 处理请求级别的错误
      hasError = true;
      errorType = error.message || "网络请求失败";
      
      // 如果有回调，通知错误
      if (onProgress) {
        onProgress(responseContent, { error: errorType });
      }
    });
    
    // 如果有错误，传递错误信息
    if (hasError) {
      return { data: responseContent, error: errorType };
    }
    
    return { data: responseContent };
  },

  /**
   * 查询对话组列表
   * @param {Object} params 查询参数
   * @param {number} [params.pageNum=1] 页码
   * @param {number} [params.pageSize=10] 每页数量
   * @returns {Promise} 返回对话组列表分页数据
   */
  getHistoryList(params = { pageNum: 1, pageSize: 10 }) {
    return http.get('/api/ai/novel/history', { params })
  },

  /**
   * 查询历史记录详细
   * @param {Object} data 请求参数
   * @param {number} data.groupId 对话组ID
   * @param {number} [data.pageNum=1] 页码
   * @param {number} [data.pageSize=10] 每页数量
   * @returns {Promise} 返回历史记录详细分页数据，每条记录包含 userContent 和 assistantContent
   */
  getHistoryDetail(data) {
    return http.post('/api/ai/novel/history/detail', data)
  },

  /**
   * 创建对话组
   * @param {Object} data 请求参数
   * @param {number} data.novelId 小说ID(必填)
   * @returns {Promise} 返回创建的对话组信息
   */
  createGroup(data) {
    return http.post('/api/ai/novel/create-group', data)
  },

  /**
   * 批量删除聊天记录
   * @param {Object} data 请求参数
   * @param {number} data.groupId 对话组ID
   * @param {number[]} data.messageIds 消息ID数组
   * @returns {Promise} 返回操作结果
   */
  batchDeleteMessages(data) {
    return http.post('/api/ai/novel/message/batch-delete', data)
  },

  /**
   * 发送消息并获取AI回复
   * @param {Object} data 参数对象
   * @returns {Promise} 请求结果
   */
  sendMessage(data) {
    return http.post('/api/chat/send', data)
  },
  
  /**
   * 获取可用的AI模型列表
   * @returns {Promise} 请求结果, 数据格式为 [{modelKey: string, description: string}]
   */
  getModelList() {
    return http.get('/api/ai/model/list/client')
  },

  /**
   * 一键成文接口 - 基于Dify的流式生成
   * @param {Object} data 请求参数
   * @param {number} data.novelId 小说ID(必填)
   * @param {number} data.wordCount 期望生成的字数(必填)
   * @param {number[]} [data.historicalChapterIds] 历史章节ID列表
   * @param {string} [data.system] 系统提示词(数字表示提示词ID，文本直接使用)
   * @param {string} [data.askFor] 用户要求/创作灵感
   * @param {number[]} [data.charactersAppearingIds] 出场角色ID列表
   * @param {string} [data.outline] 大纲内容("default"使用小说总大纲，或自定义文本)
   * @param {string} [data.indexChapter] 当前章节标题/索引
   * @param {number} [data.chartId] 图表ID(可选)
   * @param {Function} onProgress 进度回调函数，参数为当前累积的内容
   * @param {AbortController} [abortController] 用于中断请求的控制器
   * @returns {Promise} 返回AI生成的内容
   */
  async oneClickWrite(data, onProgress, abortController) {
    const token = localStorage.getItem('token')
    let responseContent = ''
    let hasError = false
    let errorType = null

    // 使用传入的 AbortController 或创建一个新的
    const controller = abortController || new AbortController()

    const response = await axios.post(
      `${import.meta.env.VITE_API_BASE_URL}/api/ai/dify-one-click-write/generate`,
      data,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        signal: controller.signal,
        validateStatus: () => true, // 不让axios抛出HTTP错误，我们自己处理
      }
    ).catch(error => {
      // 网络错误
      hasError = true
      errorType = "网络请求失败"
      
      if (onProgress) {
        onProgress(responseContent, { error: errorType })
      }
      
      console.log('【一键成文】网络请求失败:', error.message)
      return null
    })

    if (!response) {
      // 网络错误已处理
      return { data: responseContent, error: errorType }
    }

    // 检查响应类型和状态
    try {
      // 尝试解析为JSON（普通API响应）
      const jsonResponse = typeof response.data === 'string' ? JSON.parse(response.data) : response.data
      
      if (jsonResponse.code && jsonResponse.code !== 200) {
        // 服务器返回错误
        hasError = true
        errorType = "服务错误"
        
        if (onProgress) {
          onProgress(responseContent, { error: errorType })
        }
        
        console.error('【一键成文】服务器错误:', jsonResponse)
        return { data: responseContent, error: errorType }
      }
      
      // 如果是成功的JSON响应，直接返回内容
      if (jsonResponse.data) {
        responseContent = jsonResponse.data
        if (onProgress) {
          onProgress(responseContent)
        }
      }
      
    } catch (jsonError) {
      // 不是JSON格式，可能是SSE流或纯文本
      const responseText = response.data
      
      // 检查是否包含错误信息
      if (responseText.includes('系统错误') || responseText.includes('错误')) {
        hasError = true
        errorType = responseText.includes('系统错误') ? responseText : "服务错误"
        
        if (onProgress) {
          onProgress(responseContent, { error: errorType })
        }
      } else {
        // 处理为普通文本内容
        responseContent = responseText
        if (onProgress) {
          onProgress(responseContent)
        }
      }
    }
    
    // 如果有错误，传递错误信息
    if (hasError) {
      return { data: responseContent, error: errorType }
    }
    
    return { data: responseContent }
  }
}