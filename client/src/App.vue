<template>
  <div class="container app-shell py-4">
    <header class="site-header">
      <nav class="site-nav d-flex flex-wrap align-items-center">
        <RouterLink to="/books" class="brand-link"><span class="brand-mark">▤</span>책장 도서관</RouterLink>
        <RouterLink to="/books" class="nav-link-custom">도서 목록</RouterLink>
        <RouterLink v-if="authState.user?.role === 'USER'" to="/my-loans" class="nav-link-custom">내 대여 내역</RouterLink>
        <template v-if="authState.user?.role === 'ADMIN'">
          <RouterLink to="/admin/books" class="nav-link-custom">도서 관리</RouterLink>
          <RouterLink to="/admin/loans" class="nav-link-custom">대여 관리</RouterLink>
        </template>
        <span v-if="authState.user" class="ms-auto user-greeting">{{ authState.user.name }}님</span>
        <button v-if="authState.user" class="btn btn-outline-secondary btn-sm" @click="handleLogout">로그아웃</button>
        <template v-else>
          <RouterLink to="/login" class="nav-link-custom">로그인</RouterLink>
          <RouterLink to="/register" class="nav-link-custom">회원가입</RouterLink>
        </template>
      </nav>
    </header>
    <div v-if="!authState.initialized" class="alert alert-light">불러오는 중입니다.</div>
    <RouterView v-else />
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { authState, loadUser, logout } from './stores/auth.js'

const router = useRouter()
onMounted(loadUser)

function handleLogout() {
  logout()
  router.push('/books')
}
</script>
