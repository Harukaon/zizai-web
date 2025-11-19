/**
 * 菜单数据 - AI聊天引用数据源
 */

import { useEditorStore } from '@/stores/editorStore'
import { chartAPI } from '@/api/chart'
import * as promptAPI from '@/api/prompt'
import { useChatStore } from '@/stores/chatStroe'

/**
 * 获取AI聊天菜单数据
 * 注意：此函数必须在组件上下文中调用，不能在模块级别使用
 * @returns {Array} 返回菜单树数据
 */
export function getChatMenuData() {
  try {
    const editor = useEditorStore()
    // console.log('==== 获取菜单数据 ====')
    // console.log('章节数据:', editor.referenceIndices.chapterIndices)
    // console.log('角色数据:', editor.characters)
    
    // 添加批量引用选项，并保留原有的章节和角色菜单
    return [
      // 批量引用选项
      {
        id: 'batch-references',
        title: '批量引用',
        icon: 'antd-icon-star',
        children: [
          {
            id: 'all-chapters',
            title: '引用所有文章',
            icon: 'antd-icon-files',
            isLeaf: true,
            data: {
              type: 'batch',
              subtype: 'chapters',
              title: '所有文章'
            }
          },
          {
            id: 'all-characters',
            title: '引用所有角色',
            icon: 'antd-icon-users',
            isLeaf: true,
            data: {
              type: 'batch',
              subtype: 'characters',
              title: '所有角色'
            }
          }
        ]
      },
      // 原有的章节菜单
      {
        id: 'chapters',
        title: '文章',
        icon: 'antd-icon-folder',
        children: buildChapterItems(editor)
      },
      // 原有的角色菜单
      {
        id: 'characters',
        title: '角色',
        icon: 'antd-icon-folder', 
        children: buildCharacterItems(editor)
      }
    ]
  } catch (error) {
    console.error('菜单数据生成失败', error)
    return DEFAULT_MENU
  }
}

/**
 * 构建章节菜单项
 */
function buildChapterItems(editor) {
  // 检查章节数据是否存在
  if (!editor || !editor.referenceIndices || !editor.referenceIndices.chapterIndices || !editor.referenceIndices.chapterIndices.length) {
    console.log('没有文章数据')
    return [{
      id: 'no-chapters',
      title: '暂无文章',
      icon: 'antd-icon-document',
      isLeaf: true,
      disabled: true
    }]
  }
  
  return editor.referenceIndices.chapterIndices.map(chapter => {
    // 不再添加 ✓ 标记，而是使用 indexed 属性来区分
    return {
      id: `chapter-${chapter.chapterId}`,
      title: chapter.title, // 移除✓标记，只显示原始标题
      icon: 'antd-icon-document',
      data: {
        type: 'chapter',
        chapterId: chapter.chapterId,
        novelId: chapter.novelId,
        title: chapter.title,
        indexed: chapter.indexed
      },
      indexed: chapter.indexed, // 添加indexed属性用于样式控制
      isLeaf: true
    }
  })
}

/**
 * 构建角色菜单项
 */
function buildCharacterItems(editor) {
  if (!editor || !editor.characters || !editor.characters.length) {
    // console.log('没有角色数据')
    return [{
      id: 'no-characters',
      title: '暂无角色',
      icon: 'antd-icon-user',
      isLeaf: true,
      disabled: true
    }]
  }
  
  return editor.characters.map(character => {
    // console.log(`构建角色菜单: ${character.name || '未命名'}`)
    return {
      id: `character-${character.characterId}`,
      title: character.name || '未命名角色',
      icon: 'antd-icon-user',
      data: {
        type: 'character',
        characterId: character.characterId,
        name: character.name,
        description: character.description
      },
      isLeaf: true
    }
  })
}

/**
 * 默认菜单结构 - 兼容旧代码
 */
const DEFAULT_MENU = [
  {
    id: 'chapters',
    title: '文章',
    icon: 'antd-icon-folder',
    children: [
      {
        id: 'no-chapters',
        title: '暂无内容',
        icon: 'antd-icon-document',
        isLeaf: true,
        disabled: true
      }
    ]
  },
  {
    id: 'characters',
    title: '角色',
    icon: 'antd-icon-folder',
    children: [
      {
        id: 'no-characters',
        title: '暂无角色',
        icon: 'antd-icon-user',
        isLeaf: true,
        disabled: true
      }
    ]
  }
]

/**
 * 导出指向默认数据的静态引用
 * 注意：input.vue 可能直接引用此常量，所以保留为默认值
 */
export const menuData = DEFAULT_MENU

/**
 * 图标字符映射
 */
export const iconMap = {
  'antd-icon-folder': 'tabler:folder',
  'antd-icon-document': 'tabler:file-text',
  'antd-icon-user': 'tabler:user',
  'antd-icon-magic-stick': 'tabler:wand',
  'antd-icon-star': 'tabler:star',
  'antd-icon-files': 'tabler:books',
  'antd-icon-users': 'tabler:users'
}

/**
 * 获取图标对应的字符
 */
export const getIconChar = (iconName) => {
  return iconMap[iconName] || 'tabler:file-text'
}

/**
 * 全局搜索所有菜单项
 */
export const searchAllMenuItems = (items, searchText) => {
  if (!items || !Array.isArray(items)) return []
  
  const searchLower = searchText.toLowerCase()
  let results = []
  
  for (const item of items) {
    if (item.children && item.children.length > 0) {
      // If it's a category header, add it if the search text is empty
      // or if the category title matches. Then search its children.
      if (!searchText || (item.title || '').toLowerCase().includes(searchLower)) {
        const childResults = searchAllMenuItems(item.children, searchText)
        if (childResults.length > 0) {
          // Don't add the parent if search text is present and parent doesn't match
          if(searchText && !(item.title || '').toLowerCase().includes(searchLower)) {
             results = results.concat(childResults);
          } else {
             results.push({ ...item, children: childResults });
          }
        }
      } else {
      const childResults = searchAllMenuItems(item.children, searchText)
      results = results.concat(childResults)
      }
    } else {
       const itemText = (item.title || item.name || item.label || '').toLowerCase()
       if (itemText.includes(searchLower)) {
         results.push(item)
       }
    }
  }
  
  return results
}

/**
 * 异步获取最新的菜单数据
 * 此函数必须在组件上下文中调用，才能正确访问 editorStore
 */
export const fetchMenuData = async () => {
  console.log('[menuData] fetchMenuData: Starting fetch...');
  const baseMenu = getChatMenuData()
  try {
    const editor = useEditorStore()
    const chatStore = useChatStore()
    if (!editor || !editor.novelId) {
        console.log('[menuData] fetchMenuData: Aborting, no novelId in editorStore.');
        return baseMenu;
    }
    // 1. 图表
    const res = await chartAPI.getChartList(editor.novelId)
    const charts = res.data || []
    console.log('[menuData] fetchMenuData: Fetched charts', JSON.parse(JSON.stringify(charts)));
    const chartChildren = charts
      .filter(c => c.status === 2 && c.content)
      .map(c => ({
        id: `chart-${c.chartId}`,
        title: c.chartTypeName,
        icon: 'antd-icon-magic-stick', // Keep original icon for mapping
        name: c.chartTypeName, // Add name for consistency
        data: {
          type: 'chart',
          chartId: c.chartId,
          chartTypeName: c.chartTypeName
        },
        isLeaf: true
      }))
    if (chartChildren.length) {
      baseMenu.push({
        id: 'charts',
        title: '图表',
        icon: 'antd-icon-folder',
        children: chartChildren
      })
    }

    // 2. 动态提示词（基于当前选中的主提示词）
    if (chatStore.selectedPromptId) {
      try {
        let dyns = []
        const detailRes = await promptAPI.getMyPromptDetail({ promptId: chatStore.selectedPromptId })
        if (detailRes?.data?.dynamicPrompts?.length) {
          dyns = detailRes.data.dynamicPrompts
        } else {
          const marketRes = await promptAPI.getMarketPromptDetail({ promptId: chatStore.selectedPromptId })
          dyns = marketRes?.data?.dynamicPrompts || []
        }
        const promptChildren = dyns.map(dp => ({
          id: `prompt-${dp.dynamicId || dp.id || dp.promptId}`,
          title: dp.title,
          name: dp.title, // Add name for consistency
          icon: 'antd-icon-magic-stick',
          data: {
            type: 'prompt',
            promptId: dp.dynamicId || dp.id || dp.promptId,
            // mainPromptId: chatStore.selectedPromptId, // 附加主提示词ID -- 已废弃
            title: dp.title
          },
          isLeaf: true
        }))
        if (promptChildren.length) {
          baseMenu.push({
            id: 'prompts',
            title: '提示词',
            icon: 'antd-icon-folder',
            children: promptChildren
          })
        }
      } catch (e) {
        console.error('加载动态提示词失败', e)
      }
    }
  } catch (e) {
    console.error('加载菜单数据失败', e)
  }
  console.log('[menuData] fetchMenuData: Final menu structure', JSON.parse(JSON.stringify(baseMenu)));
  return baseMenu
}  