/**
 * 工具配置管理
 * 统一管理所有可用工具的名称、图标、显示名称等信息
 */

export const TOOL_CONFIG = {
  // 章节读取相关工具
  read_chapter_full_text: {
    name: 'read_chapter_full_text',
    displayName: '阅读章节',
    icon: 'tabler:file-text',
    color: 'blue',
    description: '读取指定章节的完整内容'
  },
  
  read_chapter_summary: {
    name: 'read_chapter_summary',
    displayName: '阅读章节',
    icon: 'tabler:file-description',
    color: 'green',
    description: '读取指定章节的摘要内容'
  },
  
  read_chapter_ending: {
    name: 'read_chapter_ending',
    displayName: '阅读章节',
    icon: 'tabler:file-minus',
    color: 'cyan',
    description: '读取指定章节的结尾内容'
  },
  
  read_chapter_draft: {
    name: 'read_chapter_draft',
    displayName: '阅读章节',
    icon: 'tabler:file-pencil',
    color: 'yellow',
    description: '读取指定章节的草稿内容'
  },

  // 章节操作工具
  create_chapter: {
    name: 'create_chapter',
    displayName: '创建章节',
    icon: 'tabler:file-plus',
    color: 'green',
    description: '创建新的章节'
  },
  update_chapter_title: {
    name: 'update_chapter_title',
    displayName: '修改标题',
    icon: 'tabler:heading',
    color: 'blue',
    description: '修改指定章节的标题'
  },
  
  replace_chapter_content: {
    name: 'replace_chapter_content',
    displayName: '修改章节',
    icon: 'tabler:edit',
    color: 'orange',
    description: '修改指定章节的内容'
  },
  
  apply_chapter_patch: {
    name: 'apply_chapter_patch',
    displayName: '修改章节',
    icon: 'tabler:git-merge',
    color: 'red',
    description: '对章节内容进行修改'
  },
  
  apply_fuzzy_patch: {
    name: 'apply_fuzzy_patch',
    displayName: '修改章节',
    icon: 'tabler:adjustments-horizontal',
    color: 'pink',
    description: '对内容进行模糊匹配修改'
  },

  // 角色相关工具
  create_character: {
    name: 'create_character',
    displayName: '创建角色',
    icon: 'tabler:user-plus',
    color: 'purple',
    description: '创建新的小说角色'
  },
  
  get_character_list: {
    name: 'get_character_list',
    displayName: '获取角色列表',
    icon: 'tabler:users',
    color: 'indigo',
    description: '获取小说的所有角色列表'
  },
  
  get_character_detail: {
    name: 'get_character_detail',
    displayName: '获取角色详情',
    icon: 'tabler:user',
    color: 'violet',
    description: '获取指定角色的详细信息'
  },

  // 搜索相关工具
  search_chapter_content: {
    name: 'search_chapter_content',
    displayName: '搜索章节内容',
    icon: 'tabler:search',
    color: 'gray',
    description: '搜索章节中的相关内容'
  },

  // 列表获取工具
  get_chapter_list: {
    name: 'get_chapter_list',
    displayName: '获取章节列表',
    icon: 'tabler:list',
    color: 'blue',
    description: '获取小说的章节列表'
  },
  
  get_chart_list: {
    name: 'get_chart_list',
    displayName: '获取图表列表',
    icon: 'tabler:chart-bar',
    color: 'teal',
    description: '获取小说的图表列表'
  },
  
  get_chart_detail: {
    name: 'get_chart_detail',
    displayName: '获取图表详情',
    icon: 'tabler:chart-pie',
    color: 'emerald',
    description: '获取指定图表的详细信息'
  },

  // 大纲相关工具
  get_novel_outline: {
    name: 'get_novel_outline',
    displayName: '获取小说大纲',
    icon: 'tabler:list-details',
    color: 'amber',
    description: '获取小说的大纲信息'
  },
  update_novel_outline: {
    name: 'update_novel_outline',
    displayName: '修改大纲',
    icon: 'tabler:edit',
    color: 'orange',
    description: '更新或替换小说大纲内容'
  },

  // 流程控制工具
  complete: {
    name: 'complete',
    displayName: '结束对话',
    icon: 'tabler:circle-check',
    color: 'green',
    description: '标记本次任务完成并结束对话'
  },

  // 默认工具配置（用于未知工具）
  default: {
    name: 'unknown_tool',
    displayName: '未知工具',
    icon: 'token:lai',
    color: 'gray',
    description: '执行工具操作'
  }
}

/**
 * 获取工具配置
 * @param {string} toolName 工具名称
 * @returns {Object} 工具配置对象
 */
export function getToolConfig(toolName) {
  return TOOL_CONFIG[toolName] || {
    ...TOOL_CONFIG.default,
    name: toolName,
    displayName: toolName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
  }
}

/**
 * 工具状态配置
 */
export const TOOL_STATUS_CONFIG = {
  calling: {
    label: '调用中',
    color: 'yellow',
    icon: 'tabler:loader-2',
    spin: true
  },
  executing: {
    label: '执行中',
    color: 'blue',
    icon: 'tabler:settings',
    spin: true
  },
  completed: {
    label: '已完成',
    color: 'green',
    icon: 'tabler:check',
    spin: false
  },
  error: {
    label: '执行失败',
    color: 'red',
    icon: 'tabler:x',
    spin: false
  }
}

/**
 * 获取工具状态配置
 * @param {string} status 状态名称
 * @returns {Object} 状态配置对象
 */
export function getToolStatusConfig(status) {
  return TOOL_STATUS_CONFIG[status] || TOOL_STATUS_CONFIG.calling
} 