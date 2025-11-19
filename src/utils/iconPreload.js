import { loadIcon } from '@iconify/vue'

const commonIcons = [
  'tabler:layout-grid',
  'tabler:user-circle',
  'tabler:history',
  'tabler:notebook',
  'tabler:puzzle-2',
  'tabler:plus',
  'tabler:search',
  'tabler:chevron-down',
  'tabler:lock-open',
  'tabler:badge',
  'tabler:coin',
  'tabler:user',
  'tabler:star',
  'tabler:users',
  'tabler:check',
  'tabler:clock',
  'tabler:flame',
  'tabler:file-text',
  'tabler:book',
  'tabler:home',
  'tabler:mail',
  'tabler:terminal-2',
  'tabler:crown',
  'tabler:dots-vertical',
  'tabler:edit',
  'tabler:eye',
  'tabler:eye-off',
  'tabler:download',
  'tabler:trash',
  'tabler:chevrons-right',
  'tabler:chevrons-left',
  'tabler:arrow-left',
  'tabler:chevron-right',
  'tabler:x',
  'tabler:bell'
]

// 预加载常用 Iconify 图标，统一返回 Promise 以便 .then/.catch 使用
export const preloadIcons = () => {
  // 使用 Promise.allSettled 防止个别图标失败影响整体
  return Promise.allSettled(commonIcons.map((name) => loadIcon(name))).then(() => undefined)
}
