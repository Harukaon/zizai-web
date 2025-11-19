import axios from 'axios'
import { fetchEventSource } from '@microsoft/fetch-event-source'

export const toolsAPI = {
  /**
   * Tools 聊天接口 - 对接 /api/tools/chat
   * @param {Object} data 请求参数 (ToolChatRequest 格式)
   * @param {number|null} data.conversationId 对话组ID，null时创建新对话
   * @param {number} [data.novelId] 小说ID
   * @param {number} [data.currentChapterId] 当前章节ID
   * @param {string} data.message 用户消息
   * @param {string} data.modelKey 模型Key
   * @param {Object} [data.referenceIndices] 引用信息
   * @param {Function} onMessage 消息回调函数
   * @param {Function} [onConversationId] 对话ID回调函数
   * @param {Function} [onToolEvent] 工具事件回调函数
   * @param {AbortController} [abortController] 中断控制器
   * @returns {Object} 返回包含controller、getResponseContent等方法的对象
   *   - controller: AbortController 用于取消请求
   *   - getResponseContent: Function 获取完整响应内容
   *   - hasError: Function 检查是否有错误
   *   - getErrorMessage: Function 获取错误信息
   */
  async chatWithTools(data, { onMessage, onError, onDone, onConversationId, onToolEvent } = {}, abortController) {
    // 1. 构造请求参数
    const token = localStorage.getItem('token');
    const controller = abortController || new AbortController();

    try {
      await fetchEventSource(
        `${import.meta.env.VITE_API_BASE_URL}/api/tools/chat`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(data),
          signal: controller.signal,
          openWhenHidden: true,
          onopen: async (res) => {
            if (!res.ok) {
              const message = `请求失败，状态码 ${res.status}`;
              onError && onError({ error: message });
              throw new Error(message);
            }
          },
          onmessage: (msg) => {
            const { event, data } = msg;
            switch (event) {
              case 'content':
                let text = data;
                // 如果后端把纯文本包装成 JSON 字符串（含引号与转义），尝试解析
                if (text.length >= 2 && ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'")))) {
                  try {
                    text = JSON.parse(text);
                  } catch (_) {
                    // 解析失败就保持原样
                  }
                }
                onMessage && onMessage(text);
                break;
              case 'thinking':
                // 处理 thinking 事件，传递给消息处理器，标记为thinking类型
                let thinkingText = data;
                // 同样处理可能的JSON包装
                if (thinkingText.length >= 2 && ((thinkingText.startsWith('"') && thinkingText.endsWith('"')) || (thinkingText.startsWith("'") && thinkingText.endsWith("'")))) {
                  try {
                    thinkingText = JSON.parse(thinkingText);
                  } catch (_) {
                    // 解析失败就保持原样
                  }
                }
                onMessage && onMessage(thinkingText, 'thinking'); // 第二个参数标识这是thinking消息
                break;
              case 'conversation_id':
                try {
                  const obj = JSON.parse(data);
                  obj.conversationId && onConversationId && onConversationId(obj.conversationId);
                } catch (e) {
                  console.error('解析 conversation_id 失败', e, data);
                }
                break;
              case 'tool_call_start':
              case 'tool_executing':
              case 'tool_executed':
                try {
                  const obj = JSON.parse(data);
                  onToolEvent && onToolEvent(event, obj);
                } catch (e) {
                  console.error('解析工具事件失败', e, data);
                }
                break;
              case 'done':
                onDone && onDone();
                break;
              case 'conversation_complete':
                try {
                  const obj = JSON.parse(data);
                  // 将conversation_complete事件传递给agentStore处理
                  onToolEvent && onToolEvent(event, obj);
                  
                  // 不再通过onMessage发送错误消息，改由agentStore设置错误状态
                } catch (e) {
                  console.error('解析 conversation_complete 失败', e, data);
                }
                onDone && onDone();
                break;
              case 'message_persisted':
                try {
                  const obj = JSON.parse(data);
                  // 将message_persisted事件传递给agentStore处理消息ID更新
                  onToolEvent && onToolEvent(event, obj);
                } catch (e) {
                  console.error('解析 message_persisted 失败', e, data);
                }
                break;
              case 'heartbeat':
                // 心跳事件，不需要特殊处理
                break;
              case 'error':
                onError && onError({ error: data });
                break;
              default:
                // console.warn('收到未知事件', event, data);
            }
          },
          onclose: () => {
            onDone && onDone();
          },
          onerror: (err) => {
            if (err?.name === 'AbortError') {
              console.log('请求被中断');
              return;
            }
            console.error('SSE 流错误:', err);
            onError && onError({ error: err.message || 'SSE 连接失败' });
            throw err; // 让 fetch-event-source 自动重连规则失效，直接终止
          }
        }
      );

    } catch (err) {
      if (err.name === 'AbortError') {
        console.log('请求被中断');
        onDone && onDone();
      } else {
        console.error('chatWithTools 发生错误:', err);
        onError && onError({ error: err.message || '网络请求失败' });
      }
    }

    return {
      controller,
      hasError: () => false,
      getErrorMessage: () => null,
      getResponseContent: () => ''
    };
  },

  /**
   * 查询对话组列表 - 对接 /api/tools/history
   * @param {Object} [params] 查询参数
   * @param {number} [params.pageNum=1] 页码
   * @param {number} [params.pageSize=10] 每页数量
   * @param {number} [params.novelId] 小说ID，传入后仅查询该小说下的对话历史
   * @returns {Promise} 返回对话组列表分页数据
   */
  async getHistoryList(params = { pageNum: 1, pageSize: 10 }) {
    const token = localStorage.getItem('token')
    
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL}/api/tools/history`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
          params
        }
      )
      return response.data
    } catch (error) {
      console.error('获取 Tools 历史记录失败:', error)
      throw error
    }
  },

  /**
   * 查询对话详情 - 对接 /api/tools/history/detail
   * @param {Object} data 请求参数
   * @param {number} data.groupId 对话组ID
   * @param {number} [data.pageNum=1] 页码
   * @param {number} [data.pageSize=10] 每页数量
   * @returns {Promise} 返回历史记录详细分页数据
   */
  async getHistoryDetail(data) {
    const token = localStorage.getItem('token')
    
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/tools/history/detail`,
        data,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      )
      return response.data
    } catch (error) {
      console.error('获取 Tools 对话详情失败:', error)
      throw error
    }
  },
  
  /**
   * 从指定消息ID开始删除消息 - 对接 /api/tools/history/message/{messageId}
   * @param {number} messageId 消息ID
   * @returns {Promise} 返回删除操作结果
   */
  async deleteMessagesFrom(messageId) {
    const token = localStorage.getItem('token')
    
    try {
      const response = await axios.delete(
        `${import.meta.env.VITE_API_BASE_URL}/api/tools/history/message/${messageId}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      )
      return response.data
    } catch (error) {
      console.error('删除消息失败:', error)
      throw error
    }
  }
} 