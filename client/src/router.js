import { createRouter, createWebHistory } from 'vue-router'
import { authState, loadUser } from './stores/auth.js'
import LoginView from './views/LoginView.vue'
import RegisterView from './views/RegisterView.vue'
import BooksView from './views/BooksView.vue'
import MyLoansView from './views/MyLoansView.vue'
import AdminBooksView from './views/AdminBooksView.vue'
import AdminLoansView from './views/AdminLoansView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/books' },
    { path: '/login', component: LoginView },
    { path: '/register', component: RegisterView },
    { path: '/books', component: BooksView },
    { path: '/my-loans', component: MyLoansView, meta: { requiresAuth: true } },
    { path: '/admin/books', component: AdminBooksView, meta: { requiresAuth: true, requiresAdmin: true } },
    { path: '/admin/loans', component: AdminLoansView, meta: { requiresAuth: true, requiresAdmin: true } }
  ]
})

router.beforeEach(async (to) => {
  await loadUser()
  if (to.meta.requiresAuth && !authState.user) return { path: '/login', query: { redirect: to.fullPath } }
  if (to.meta.requiresAdmin && authState.user?.role !== 'ADMIN') return { path: '/books' }
})

export default router
