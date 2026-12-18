<template>
  <main class="row justify-content-center auth-page">
    <section class="col-md-6 col-lg-4 auth-card">
      <h1 class="h3 mb-4">로그인</h1>
      <div v-if="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>
      <form @submit.prevent="submit">
        <label class="form-label" for="username">아이디</label>
        <input id="username" v-model.trim="form.username" class="form-control mb-3" required autocomplete="username" />
        <label class="form-label" for="password">비밀번호</label>
        <input id="password" v-model="form.password" type="password" class="form-control mb-3" required autocomplete="current-password" />
        <button class="btn btn-primary w-100" :disabled="submitting">{{ submitting ? '로그인 중...' : '로그인' }}</button>
      </form>
      <p class="mt-3">계정이 없나요? <RouterLink to="/register">회원가입</RouterLink></p>
    </section>
  </main>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { login } from '../stores/auth.js'

const router = useRouter()
const route = useRoute()
const form = reactive({ username: '', password: '' })
const errorMessage = ref('')
const submitting = ref(false)

function getError(error) {
  return error.response?.data?.message || '로그인에 실패했습니다.'
}

async function submit() {
  errorMessage.value = ''
  submitting.value = true
  try {
    await login(form)
    router.push(typeof route.query.redirect === 'string' ? route.query.redirect : '/books')
  } catch (error) {
    errorMessage.value = getError(error)
  } finally {
    submitting.value = false
  }
}
</script>
