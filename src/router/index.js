import { createRouter, createWebHistory } from 'vue-router'
import Home from '@/views/Home.vue'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: Home,
    meta: {
      showHeader: true,
      showSidebar: false,
      showFooter: false
    }
  },
  {
    path: '/inbox',
    component: () => import('@/views/Inbox/Inbox.vue'),
    meta: {
      requiresAuth: true,
      showHeader: false,
      showSidebar: true,
      showFooter: false
    }
  },
  {
    path: '/novel',
    component: () => import('@views/novel/novelHome/index.vue'),
    meta: {
      requiresAuth: true, // 需要登录
      showHeader: false,
      showSidebar: true,
      showFooter: false
    }
  },
  {
    path: '/novel/save',
    component: () => import('@/views/novel/saveNovel/index.vue'),
    meta: {
      requiresAuth: true, // 需要登录
      showHeader: false,
      showSidebar: true,
      showFooter: false
    }
  },
  {
    path: '/novel/save/:novelId',
    component: () => import('@/views/novel/saveNovel/index.vue'),
    meta: {
      requiresAuth: true,
      showHeader: false,
      showSidebar: true,
      showFooter: false
    }
  },
  /*
  {
    path: '/novel/ai-create',
    component: () => import('@/views/novel/aiNovelCreate/index.vue'),
    meta: {
      requiresAuth: true,
      showHeader: false,
      showSidebar: true,
      showFooter: false
    }
  },
  */
  {
    path: '/novel/write/:novelId',
    component: () => import('@views/novel/novelWrite/index.vue'),
    meta: {
      requiresAuth: true,
      showHeader: false,
      showSidebar: true,
      showFooter: false
    }
  },
  {
    path: '/preview/:accessHash/:page?',
    component: () => import('@/views/novel/preview/index.vue'),
    meta: {
      requiresAuth: false, // 不需要登录
      showHeader: false,
      showSidebar: false,
      showFooter: false
    }
  },
  {
    path: '/ai-test',
    component: () => import('@/views/ai-test/test.vue'),
    meta: {
      requiresAuth: false,
      showHeader: false,
      showSidebar: false,
      showFooter: false
    }
  },
  {
    path: '/test',
    component: () => import('@/views/test.vue'),
    meta: {
      requiresAuth: false,
      showHeader: false,
      showSidebar: false,
      showFooter: false
    }
  },
  {
    path: '/test2',
    component: () => import('@/views/test2.vue'),
    meta: {
      requiresAuth: false,
      showHeader: false,
      showSidebar: false,
      showFooter: false
    }
  },
  {
    path: '/monaco-test',
    name: 'MonacoTest',
    component: () => import('@/views/MonacoTest.vue'),
    meta: {
      requiresAuth: false,
      showHeader: false,
      showSidebar: false,
      showFooter: false
    }
  },
  {
    path: '/pay-test',
    component: () => import('@/views/pay-test.vue'),
    meta: {
      requiresAuth: true,
      showHeader: true,
      showSidebar: false,
      showFooter: false
    }
  },
  {
    path: '/ai-inspiration',
    name: 'AiInspiration',
    component: () => import('@/views/novel/aiNovelCreate/AiNovelCreate.vue'),
    meta: {
      requiresAuth: false,
      showHeader: false,
      showSidebar: true,
      showFooter: false
    }
  },
  {
    path: '/ai-novel-v2',
    name: 'AiNovelV2',
    component: () => import('@/views/novel/aiNovelCreate/AiNovelCreateV2.vue'),
    meta: {
      requiresAuth: false,
      showHeader: false,
      showSidebar: true,
      showFooter: false
    }
  },
  {
    path: '/prompt-tool',
    name: 'PromptTool',
    component: () => import('@/views/tool/PromptTool.vue'),
    meta: {
      requiresAuth: true,
      showHeader: false,
      showSidebar: true,
      showFooter: false
    }
  },
  {
    path: '/prompt-tool/create',
    name: 'PromptCreate',
    component: () => import('@/views/tool/PromptEditorPage.vue'),
    meta: {
      requiresAuth: true,
      showHeader: false,
      showSidebar: true,
      showFooter: false
    }
  },
  {
    path: '/prompt-tool/edit/:id',
    name: 'PromptEdit',
    component: () => import('@/views/tool/PromptEditorPage.vue'),
    meta: {
      requiresAuth: true,
      showHeader: false,
      showSidebar: true,
      showFooter: false
    }
  },
  /*
  {
    path: '/tooltip-test',
    name: 'TooltipTest',
    component: () => import('@/views/tooltip-test.vue'),
    meta: {
      requiresAuth: false,
      showHeader: true,
      showSidebar: false,
      showFooter: false
    }
  }
  */
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  if (to.meta.requiresAuth && !token) {
    next('/')
  } else {
    next()
  }
})

export default router
