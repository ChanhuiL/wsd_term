<template>
  <main class="row justify-content-center auth-page">
    <section class="col-md-6 col-lg-4 auth-card">
      <h1 class="h3 mb-4">회원가입</h1>
      <div v-if="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>
      <form @submit.prevent="submit">
        <label class="form-label" for="name">이름</label>
        <input id="name" v-model.trim="form.name" class="form-control mb-3" required />
        <label class="form-label" for="username">아이디</label>
        <input id="username" v-model.trim="form.username" class="form-control mb-3" required autocomplete="username" />
        <label class="form-label" for="password">비밀번호</label>
        <input id="password" v-model="form.password" type="password" minlength="8" class="form-control mb-3" required autocomplete="new-password" />
        <button class="btn btn-primary w-100" :disabled="submitting">{{ submitting ? '가입 중...' : '회원가입' }}</button>
      </form>
      <p class="mt-3">이미 계정이 있나요? <RouterLink to="/login">로그인</RouterLink></p>
    </section>
  </main>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { register } from '../stores/auth.js'

const router = useRouter()
const form = reactive({ name: '', username: '', password: '' })
const errorMessage = ref('')
const submitting = ref(false)

async function submit() {
  errorMessage.value = ''
  submitting.value = true
  try {
    await register(form)
    router.push('/books')
  } catch (error) {
    errorMessage.value = error.response?.data?.message || '회원가입에 실패했습니다.'
  } finally {
    submitting.value = false
  }
}
</script>
