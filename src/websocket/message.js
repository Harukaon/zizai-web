/**
 * WebSocket消息处理模块
 */
import { parseMessage } from './utils';
import { useAgentStore } from '@/stores/agentStore';
import { useEditorStore } from '@/stores/editorStore';

/**
 * 创建消息对象
 * @param {string} type - 消息类型
 * @param {string} content - 消息内容
 * @param {string|null} receiverId - 接收者ID
 * @param {object} extraParams - 附加参数
 * @param {string} connectionId - 当前连接ID
 * @returns {object} 消息对象
 */
export function createMessage(type, content, receiverId, connectionId, extraParams = {}) {
  return {
    type,
    content,
    receiverId,
    timestamp: Date.now(),
    params: {
      ...extraParams,
      connectionId
    }
  };
}

/**
 * 发送WebSocket消息
 * @param {WebSocket} socket - WebSocket实例
 * @param {string} type - 消息类型
 * @param {string} content - 消息内容
 * @param {string|null} receiverId - 接收者ID
 * @param {string} connectionId - 当前连接ID
 * @param {object} extraParams - 附加参数
 * @returns {boolean} 发送是否成功
 */
export function sendMessage(socket, type, content, receiverId, connectionId, extraParams = {}) {
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    console.error('WebSocket未连接');
    return false;
  }
  
  const message = createMessage(type, content, receiverId, connectionId, extraParams);
  
  try {
    socket.send(JSON.stringify(message));
    return true;
  } catch (error) {
    console.error('发送WebSocket消息失败:', error);
    return false;
  }
}

/**
 * 处理接收到的WebSocket消息
 * @param {string} data - 消息数据
 * @param {Function} chatHandler - 聊天消息处理函数
 * @param {Function} systemHandler - 系统消息处理函数
 * @param {Function} heartbeatHandler - 心跳响应处理函数
 * @param {Map<string, Function>} customHandlers - 自定义消息类型处理函数
 * @returns {object|null} 解析后的消息对象
 */
export function handleReceivedMessage(data, chatHandler, systemHandler, heartbeatHandler, customHandlers = new Map()) {
  const message = parseMessage(data);
  
  if (!message) {
    return null;
  }
  
  
  // 根据消息类型分发
  switch (message.type) {
    case 'chat':
      if (chatHandler) chatHandler(message);
      break;
    case 'system':
      if (systemHandler) systemHandler(message);
      break;
    case 'heartbeat':
      if (heartbeatHandler) heartbeatHandler(message);
      break;
    case 'message_id_update':
      // 特殊处理消息ID更新
      if (customHandlers.has('message_id_update')) {
        customHandlers.get('message_id_update')(message);
      } else {
      }
      break;
    case 'tool_message':
      // 特殊处理工具消息 - 直接转发给agentStore处理
      try {
        useAgentStore().updateToolMessage(message);
      } catch (error) {
        console.error('转发工具消息时出错:', error);
      }
      break;
    case 'draft_status':
      // 已改为SSE统一处理，此WebSocket处理已废弃
      console.warn('draft_status WebSocket消息已废弃，请使用SSE机制');
      break;
    default:
      // 处理自定义消息类型
      if (customHandlers.has(message.type)) {
        customHandlers.get(message.type)(message);
      } else {
        console.warn('未处理的WebSocket消息类型:', message.type);
      }
  }
  
  return message;
} 