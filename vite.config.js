import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@components': path.resolve(__dirname, './src/components'),
      '@assets': path.resolve(__dirname, './src/assets'),
      '@views': path.resolve(__dirname, './src/views'),
      '@utils': path.resolve(__dirname, './src/utils'),
      '@api': path.resolve(__dirname, './src/api'),  // 添加 api 别名
    }
  },
  server: {
    host: '0.0.0.0',  // 监听所有地址
    port: 5173,       // 指定开发服务器端口（匹配Tauri配置）
    strictPort: true, // 如果端口已被占用，则尝试下一个可用端口
    // https: false,      // 是否启用 https
    open: false,      // 是否自动打开浏览器
    cors: true,       // 允许跨域
    proxy: {},        // 代理配置
    hmr: {            // 热更新配置
      overlay: true   // 当编译出错时，会在浏览器窗口上显示错误
    }
  }
})
