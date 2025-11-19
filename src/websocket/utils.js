/**
 * WebSocket相关工具函数
 */
import { v4 as uuidv4 } from 'uuid';

/**
 * 生成唯一的连接ID (UUID v4)
 * @returns {string} UUID字符串
 */
export function generateConnectionId() {
  return uuidv4();
}

/**
 * 从localStorage获取token
 * @returns {string|null} 用户token
 */
export function getToken() {
  return localStorage.getItem('token');
}

/**
 * 从localStorage获取用户ID
 * @returns {string|null} 用户ID
 */
export function getUserId() {
  const userInfo = localStorage.getItem('userInfo');
  return userInfo ? JSON.parse(userInfo).userId : null;
}

/**
 * 构建WebSocket连接URL
 * @param {string} connectionId - 连接ID
 * @returns {string} WebSocket连接URL
 */
export function buildWebSocketUrl(connectionId) {
  const token = getToken();
  const configuredUrl = import.meta.env.VITE_WEBSOCKET_URL;
  const baseUrl = configuredUrl || 'ws://localhost:8080/ws';
  
  
  return `${baseUrl}?token=${token}&connectionId=${connectionId}`;
}

/**
 * 预处理接收到的消息
 * @param {string} messageData - 消息数据
 * @returns {object|null} 解析后的消息对象
 */
export function parseMessage(messageData) {
  try {
    return JSON.parse(messageData);
  } catch (error) {
    console.error('解析WebSocket消息失败:', error);
    return null;
  }
} 