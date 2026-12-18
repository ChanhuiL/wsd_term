<template>
  <main>
    <div class="d-flex justify-content-between align-items-center mb-4">
      <h1>관리자 대여 관리</h1>
      <button class="btn btn-outline-secondary" :disabled="loading" @click="loadLoans">새로고침</button>
    </div>
    <div v-if="message" class="alert" :class="messageType">{{ message }}</div>
    <div v-if="loading" class="text-muted">대여 목록을 불러오는 중입니다.</div>
    <div v-else-if="loans.length === 0" class="alert alert-light">대여 내역이 없습니다.</div>
    <div v-else class="table-responsive">
      <table class="table align-middle">
        <thead><tr><th>회원</th><th>도서</th><th>신청일</th><th>상태</th><th>예정일</th><th>작업</th></tr></thead>
        <tbody>
          <tr v-for="loan in loans" :key="loan.id">
            <td>{{ loan.user_name }}<small class="d-block text-muted">{{ loan.username }}</small></td>
            <td>{{ loan.title }}</td>
            <td>{{ formatDate(loan.requested_at) }}</td>
            <td><span class="badge status-badge" :class="statusClass(loan.status)">{{ statusLabel(loan.status) }}</span></td>
            <td>{{ loan.due_at ? formatDate(loan.due_at) : '-' }}</td>
            <td class="text-nowrap">
              <template v-if="actionId === loan.id">처리 중...</template>
              <template v-else-if="loan.status === 'PENDING'">
                <button class="btn btn-sm btn-primary me-1" @click="runAction(loan.id, 'approve')">승인</button>
                <button class="btn btn-sm btn-outline-danger" @click="runAction(loan.id, 'reject')">거절</button>
              </template>
              <button v-else-if="loan.status === 'BORROWED'" class="btn btn-sm btn-success" @click="runAction(loan.id, 'returnBook')">반납 처리</button>
              <span v-else class="text-muted">-</span>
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
const actionId = ref(null)
const message = ref('')
const messageType = ref('alert-success')
const labels = { PENDING: '신청 중', BORROWED: '대여 중', RETURNED: '반납 완료', CANCELLED: '취소', REJECTED: '거절' }
const statusLabel = (status) => labels[status] || status
const statusClass = (status) => `status-${status.toLowerCase()}`
const formatDate = (value) => new Date(value).toLocaleString('ko-KR')

async function loadLoans() {
  loading.value = true
  try {
    loans.value = (await loansApi.all()).data.loans
  } catch (error) {
    messageType.value = 'alert-danger'
    message.value = error.response?.data?.message || '대여 목록을 불러오지 못했습니다.'
  } finally {
    loading.value = false
  }
}

async function runAction(id, action) {
  actionId.value = id
  try {
    await loansApi[action](id)
    messageType.value = 'alert-success'
    message.value = '대여 상태를 변경했습니다.'
    await loadLoans()
  } catch (error) {
    messageType.value = 'alert-danger'
    message.value = error.response?.data?.message || '대여 상태 변경에 실패했습니다.'
  } finally {
    actionId.value = null
  }
}

onMounted(loadLoans)
</script>
