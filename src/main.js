
import './lib/monaco-editor-workers'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
// import ElementPlus from 'element-plus'
// import 'element-plus/dist/index.css'

// import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import Antd, { message as antdMessage } from 'ant-design-vue'
import 'ant-design-vue/dist/reset.css'
import './style.css'
import { preloadIcons } from './utils/iconPreload'
import App from './App.vue'
import router from './router'
import jQuery from 'jquery'
import { connectWebSocket, onSystemMessage, onMessageType, onMessageIdUpdate } from './websocket'
import { useEditorStore } from './stores/editorStore'
import { useChatStore } from './stores/chatStroe'

// 全局变量配置
const app = createApp(App)
const pinia = createPinia()

// 注册所有图标
// for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
//   app.component(key, component)
// }

// 全局变量
app.config.globalProperties.$config = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000',
  appName: 'Vue3 App'
}

// app.use(ElementPlus)
// 全局配置 Ant Design message，限制同屏最大数量，防止弹窗刷屏
antdMessage.config({
  maxCount: 3,       // 同时最多显示 3 条
})

app.use(Antd)
app.use(router)
app.use(pinia)

window.jQuery = window.$ = jQuery

// 注册全局系统消息处理
onSystemMessage((message) => {
  // 处理全局系统消息，例如显示通知
  console.log('全局系统消息:', message)
  
  // 修改为使用Antd的通知组件
  import('ant-design-vue').then(({ message: antdMessage }) => {
    antdMessage.info({
      content: message.content,
      duration: 3,
    })
  })
})

// 注册大纲状态更新消息处理
onMessageType('outline_status', (message) => {
  console.log('收到大纲状态更新:', message)
  
  // 获取editorStore并调用更新方法
  const editorStore = useEditorStore()
  
  // 如果消息中包含params和event信息，则更新章节索引状态
  if (message.params && message.params.event) {
    const { chapterId, novelId, processStatus } = message.params.event
    
    // 更新单个章节的索引状态
    editorStore.updateChapterIndexStatus({
      chapterId,
      novelId,
      processStatus,
      message: message.params.event.message
    })
  }
})

// 注册消息ID更新处理器
onMessageIdUpdate((message) => {
  
  // 获取chatStore
  const chatStore = useChatStore()
  
  // 更新最后一条消息的ID
  if (message.params && message.params.messageId) {
    chatStore.updateLastMessageId(message.params.messageId)
  }
})

// 路由守卫中连接WebSocket
router.beforeEach((to, from, next) => {
  // 如果用户已登录，确保在任何路由都连接WebSocket
  const isLoggedIn = localStorage.getItem('token')
  
  if (isLoggedIn) {
    // 使用setTimeout确保在路由导航完成后初始化WebSocket
    // 避免阻塞路由导航
    setTimeout(() => {
      // 不需要检查初始化标志，initWebSocket内部会处理关闭现有连接
      connectWebSocket().catch(err => {
        console.error('WebSocket连接失败:', err);
        // 连接失败由内部重连机制处理，不需要额外处理
      });
    }, 0);
  }
  
  next();
});

app.mount('#app');

// 后台预加载常用 Iconify 图标，不阻塞 UI
preloadIcons().catch(() => {/* 忽略失败 */});

