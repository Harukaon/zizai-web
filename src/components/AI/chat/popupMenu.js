/**
 * MenuItem 结构:
 * {
 *   id: string - 唯一标识
 *   title: string - 显示标题
 *   icon?: string - 可选图标
 *   data?: object - 附加数据
 *   children?: MenuItem[] - 子菜单项
 *   isBack?: boolean - 是否为返回项
 * }
 * 
 * SelectResult 结构:
 * { type: 'leaf', item: MenuItem } - 选中了叶子节点
 * { type: 'folder', item: MenuItem } - 选中了文件夹
 * { type: 'back' } - 选中了返回项
 */

export class PopupMenu {
  constructor() {
    this.root = []
    this.path = [] // stack of entered folders
    this.idx = 0
  }

  setRoot(tree) {
    this.root = tree
    this.path.length = 0
    this.idx = 0
  }

  /**
   * 更新根节点数据而不重置导航路径
   * @param {Array} tree - 新的菜单树数据
   */
  updateRoot(tree) {
    this.root = tree;
  }

  /** current level items incl back */
  get items() {
    let level = this.root
    for (const seg of this.path) {
      const found = level.find(i => i.id === seg.id)
      level = found?.children ?? []
    }
    return this.path.length
      ? [{ id: '__back', title: '返回上一层', isBack: true }, ...level]
      : level
  }

  get activeIndex() { return this.idx }

  // 设置当前活动索引 (例如，用于鼠标点击)
  setActiveIndex(i) {
    const len = this.items.length
    if (!len) return
    this.idx = Math.max(0, Math.min(i, len - 1))
  }

  // 深度辅助函数 (0 = 根级, >0 = 在文件夹内)
  get depth() { return this.path.length }

  moveUp() {
    const len = this.items.length
    if (!len) return
    this.idx = (this.idx + len - 1) % len
  }

  moveDown() {
    const len = this.items.length
    if (!len) return
    this.idx = (this.idx + 1) % len
  }

  selectCurrent() {
    const item = this.items[this.idx]
    if (!item) return null
    if (item.isBack) {
      this.path.pop();
      this.idx = 0
      return { type: 'back' }
    }
    if (item.children && item.children.length) {
      this.path.push(item)
      this.idx = 0
      return { type: 'folder', item }
    }
    return { type: 'leaf', item }
  }

  escape() {
    if (this.path.length) {
      this.path.pop()
      this.idx = 0
      return true
    }
    return false // let caller close popup
  }

  reset() {
    this.path = []
    this.idx = 0
  }
} 