<template>
  <main>
    <div class="d-flex justify-content-between align-items-center mb-4">
      <h1>내 대여 내역</h1>
      <button class="btn btn-outline-secondary" :disabled="loading" @click="loadLoans">새로고침</button>
    </div>
    <div v-if="message" class="alert" :class="messageType">{{ message }}</div>
    <div v-if="loading" class="text-muted">대여 내역을 불러오는 중입니다.</div>
    <div v-else-if="loans.length === 0" class="alert alert-light">대여 내역이 없습니다.</div>
    <div v-else class="table-responsive">
      <table class="table align-middle">
        <thead><tr><th>도서</th><th>신청일</th><th>상태</th><th>반납 예정일</th><th></th></tr></thead>
        <tbody>
          <tr v-for="loan in loans" :key="loan.id">
            <td>{{ loan.title }}<small class="d-block text-muted">{{ loan.author }}</small></td>
            <td>{{ formatDate(loan.requested_at) }}</td>
            <td><span class="badge status-badge" :class="statusClass(loan.status)">{{ statusLabel(loan.status) }}</span></td>
            <td>{{ loan.due_at ? formatDate(loan.due_at) : '-' }}</td>
            <td>
              <button v-if="loan.status === 'PENDING'" class="btn btn-sm btn-outline-danger" :disabled="cancellingId === loan.id" @click="cancelLoan(loan.id)">신청 취소</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </main>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { loansApi } from '../api/loans.js'

const loans = ref([])
const loading = ref(false)
const cancellingId = ref(null)
const message = ref('')
const messageType = ref('alert-success')

const labels = { PENDING: '신청 중', BORROWED: '승인됨', RETURNED: '반납함', CANCELLED: '취소됨', REJECTED: '거부됨' }
const statusLabel = (status) => labels[status] || status
const statusClass = (status) => `status-${status.toLowerCase()}`
const formatDate = (value) => new Date(value).toLocaleString('ko-KR')

async function loadLoans() {
  loading.value = true
  try {
    loans.value = (await loansApi.mine()).data.loans
  } catch (error) {
    messageType.value = 'alert-danger'
    message.value = error.response?.data?.message || '대여 내역을 불러오지 못했습니다.'
  } finally {
    loading.value = false
  }
}

async function cancelLoan(id) {
  cancellingId.value = id
  try {
    await loansApi.cancel(id)
    messageType.value = 'alert-success'
    message.value = '대여 신청을 취소했습니다.'
    await loadLoans()
  } catch (error) {
    messageType.value = 'alert-danger'
    message.value = error.response?.data?.message || '대여 신청 취소에 실패했습니다.'
  } finally {
    cancellingId.value = null
  }
}

onMounted(loadLoans)
</script>
