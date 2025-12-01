# Fiction AI 前端开发规范

## 技术栈
Vue 3 + Vite + Element Plus + TipTap + Tailwind CSS + Pinia

## 代码规范
- 使用 `<script setup>` 语法
- 复杂业务逻辑用中文注释
- 组件用 PascalCase，文件用 kebab-case
- API 请求统一放 `src/api/` 目录

## 项目结构
- `src/views/` - 页面组件
- `src/components/` - 公共组件
- `src/api/` - 接口请求
- `src/stores/` - Pinia 状态管理
