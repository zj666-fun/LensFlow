import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/Home.vue'),
    meta: { title: '灵感' },
  },
  {
    path: '/detail/:id',
    name: 'Detail',
    component: () => import('@/views/Detail.vue'),
    meta: { title: '作品详情' },
  },
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('@/views/Profile.vue'),
    meta: { title: '我的灵感集' },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    return { top: 0 }
  },
})

// Route preload using requestIdleCallback
router.afterEach((to) => {
  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(() => {
      // Preload detail route for faster navigation
      if (to.name === 'Home') {
        import('@/views/Detail.vue')
      }
    })
  }
})

export default router
