<template>
  <main>
    <h1 class="mb-4">관리자 도서 관리</h1>
    <div v-if="message" class="alert" :class="messageType">{{ message }}</div>
    <section class="card mb-4">
      <div class="card-body">
        <h2 class="h5">도서 등록</h2>
        <form class="row g-2" @submit.prevent="createBook">
          <div class="col-md-4"><input v-model.trim="newBook.title" class="form-control" placeholder="제목" required /></div>
          <div class="col-md-3"><input v-model.trim="newBook.author" class="form-control" placeholder="저자" required /></div>
          <div class="col-md-2"><input v-model.number="newBook.totalCount" type="number" min="0" class="form-control" placeholder="전체 수량" required /></div>
          <div class="col-md-3"><button class="btn btn-primary w-100" :disabled="submitting">등록</button></div>
        </form>
      </div>
    </section>
    <div v-if="loading" class="text-muted">도서 목록을 불러오는 중입니다.</div>
    <div v-else class="table-responsive">
      <table class="table align-middle">
        <thead><tr><th>제목</th><th>저자</th><th>전체</th><th>가능</th><th>상태</th><th>작업</th></tr></thead>
        <tbody>
          <tr v-for="book in books" :key="book.id">
            <template v-if="editingId === book.id">
              <td><input v-model.trim="editingBook.title" class="form-control" /></td>
              <td><input v-model.trim="editingBook.author" class="form-control" /></td>
              <td><input v-model.number="editingBook.totalCount" type="number" min="0" class="form-control" /></td>
              <td>{{ book.available_count }}</td>
              <td>{{ book.is_active ? '활성' : '비활성' }}</td>
              <td class="text-nowrap"><button class="btn btn-sm btn-primary me-1" @click="updateBook">저장</button><button class="btn btn-sm btn-outline-secondary" @click="editingId = null">취소</button></td>
            </template>
            <template v-else>
              <td>{{ book.title }}</td><td>{{ book.author }}</td><td>{{ book.total_count }}</td><td>{{ book.available_count }}</td>
              <td><span class="badge" :class="book.is_active ? 'text-bg-success' : 'text-bg-secondary'">{{ book.is_active ? '활성' : '비활성' }}</span></td>
              <td class="text-nowrap"><button class="btn btn-sm btn-outline-primary me-1" @click="startEdit(book)">수정</button><button v-if="book.is_active" class="btn btn-sm btn-outline-danger" @click="deactivateBook(book.id)">비활성화</button></td>
            </template>
          </tr>
        </tbody>
      </table>
    </div>
  </main>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { booksApi } from '../api/books.js'

const books = ref([])
const loading = ref(false)
const submitting = ref(false)
const editingId = ref(null)
const editingBook = reactive({ title: '', author: '', totalCount: 0 })
const newBook = reactive({ title: '', author: '', totalCount: 1 })
const message = ref('')
const messageType = ref('alert-success')

function showError(error, fallback) {
  messageType.value = 'alert-danger'
  message.value = error.response?.data?.message || fallback
}

async function loadBooks() {
  loading.value = true
  try {
    books.value = (await booksApi.list(true)).data.books
  } catch (error) {
    showError(error, '도서 목록을 불러오지 못했습니다.')
  } finally {
    loading.value = false
  }
}

async function createBook() {
  submitting.value = true
  try {
    await booksApi.create(newBook)
    messageType.value = 'alert-success'
    message.value = '도서를 등록했습니다.'
    newBook.title = ''; newBook.author = ''; newBook.totalCount = 1
    await loadBooks()
  } catch (error) {
    showError(error, '도서 등록에 실패했습니다.')
  } finally {
    submitting.value = false
  }
}

function startEdit(book) {
  editingId.value = book.id
  editingBook.title = book.title
  editingBook.author = book.author
  editingBook.totalCount = book.total_count
}

async function updateBook() {
  try {
    await booksApi.update(editingId.value, editingBook)
    messageType.value = 'alert-success'
    message.value = '도서 정보를 수정했습니다.'
    editingId.value = null
    await loadBooks()
  } catch (error) {
    showError(error, '도서 수정에 실패했습니다.')
  }
}

async function deactivateBook(id) {
  if (!window.confirm('이 도서를 비활성화하시겠습니까?')) return
  try {
    await booksApi.deactivate(id)
    messageType.value = 'alert-success'
    message.value = '도서를 비활성화했습니다.'
    await loadBooks()
  } catch (error) {
    showError(error, '도서 비활성화에 실패했습니다.')
  }
}

onMounted(loadBooks)
</script>
