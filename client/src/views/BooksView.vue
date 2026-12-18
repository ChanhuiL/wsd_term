<template>
  <main>
    <div class="d-flex justify-content-between align-items-center mb-4">
      <div>
        <h1>도서 목록</h1>
        <p class="text-muted mb-0">대여할 도서를 선택해주세요.</p>
      </div>
      <button class="btn btn-outline-secondary" :disabled="loading" @click="loadBooks">새로고침</button>
    </div>
    <div v-if="message" class="alert" :class="messageType">{{ message }}</div>
    <div v-if="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>
    <div v-if="loading" class="text-muted">도서 목록을 불러오는 중입니다.</div>
    <div v-else-if="books.length === 0" class="alert alert-light">등록된 도서가 없습니다.</div>
    <div v-else class="row g-3">
      <div v-for="book in books" :key="book.id" class="col-md-6 col-lg-4">
        <article class="card h-100">
          <div class="card-body d-flex flex-column">
            <h2 class="h5">{{ book.title }}</h2>
            <p class="text-muted">{{ book.author }}</p>
            <p class="mb-3">대여 가능: {{ book.available_count }} / {{ book.total_count }}</p>
            <template v-if="authState.user?.role === 'USER'">
              <button
                class="btn mt-auto"
                :class="activeLoanByBook[book.id] || book.available_count < 1 ? 'btn-outline-secondary' : 'btn-primary'"
                :disabled="submittingId === book.id || Boolean(activeLoanByBook[book.id]) || book.available_count < 1"
                :title="activeLoanByBook[book.id] ? '진행 중인 대여가 있어 신청할 수 없습니다.' : book.available_count < 1 ? '대여 가능한 재고가 없습니다.' : ''"
                @click="requestLoan(book.id)"
              >
                {{ submittingId === book.id ? '신청 중...' : activeLoanByBook[book.id] ? statusLabel(activeLoanByBook[book.id].status) : book.available_count < 1 ? '재고 없음' : '대여 신청' }}
              </button>
              <small v-if="activeLoanByBook[book.id]" class="loan-hint mt-2">
                이미 진행 중인 대여 신청이 있습니다.
              </small>
              <small v-else-if="book.available_count < 1" class="loan-hint mt-2">
                현재 대여 가능한 재고가 없습니다.
              </small>
            </template>
            <RouterLink v-else-if="!authState.user" to="/login" class="btn btn-outline-primary mt-auto">로그인 후 신청</RouterLink>
          </div>
        </article>
      </div>
    </div>
  </main>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { booksApi } from '../api/books.js'
import { loansApi } from '../api/loans.js'
import { authState } from '../stores/auth.js'

const books = ref([])
const myLoans = ref([])
const loading = ref(false)
const submittingId = ref(null)
const message = ref('')
const messageType = ref('alert-success')
const errorMessage = ref('')
const statusLabels = { PENDING: '신청 중', BORROWED: '승인됨', RETURNED: '반납함', CANCELLED: '취소됨', REJECTED: '거부됨' }
const statusLabel = (status) => statusLabels[status] || status
const activeLoanByBook = computed(() => Object.fromEntries(
  myLoans.value
    .filter((loan) => ['PENDING', 'BORROWED'].includes(loan.status))
    .map((loan) => [loan.book_id, loan])
))

async function loadBooks() {
  loading.value = true
  errorMessage.value = ''
  try {
    books.value = (await booksApi.list()).data.books
  } catch (error) {
    errorMessage.value = error.response?.data?.message || '도서 목록을 불러오지 못했습니다.'
  } finally {
    loading.value = false
  }
}

async function requestLoan(bookId) {
  submittingId.value = bookId
  message.value = ''
  try {
    await loansApi.create(bookId)
    messageType.value = 'alert-success'
    message.value = '대여 신청이 완료되었습니다.'
    await loadMyLoans()
  } catch (error) {
    messageType.value = 'alert-danger'
    message.value = error.response?.data?.message || '대여 신청에 실패했습니다.'
  } finally {
    submittingId.value = null
  }
}

async function loadMyLoans() {
  if (authState.user?.role !== 'USER') return
  try {
    myLoans.value = (await loansApi.mine()).data.loans
  } catch (error) {
    errorMessage.value = error.response?.data?.message || '대여 상태를 불러오지 못했습니다.'
  }
}

onMounted(() => {
  loadBooks()
  loadMyLoans()
})
</script>
