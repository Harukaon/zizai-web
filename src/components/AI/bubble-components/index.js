import { markRaw } from 'vue'

// 导入所有气泡内容组件
import basics from '../component/basics.vue'
// 导入新组件
import NovelGenerator from '../component/NovelGenerator.vue'
import CharacterGenerator from '../component/CharacterGenerator.vue'

// 组件映射表
export const BUBBLE_COMPONENTS = {

    // 基础对话

    basics: {
        component: markRaw(basics),
    },
   
    // AI生成小说
    novelGenerator: {
        component: markRaw(NovelGenerator),
    },
    // AI生成角色
    characterGenerator: {
        component: markRaw(CharacterGenerator),
    },
    
}

// 获取组件配置
export const getBubbleComponent = (key) => {
    return BUBBLE_COMPONENTS[key] || null
}

// 获取所有可用的组件键名
export const getAvailableKeys = () => {
    return Object.keys(BUBBLE_COMPONENTS)
}

// 验证组件键名是否有效
export const isValidKey = (key) => {
    return key in BUBBLE_COMPONENTS
} 