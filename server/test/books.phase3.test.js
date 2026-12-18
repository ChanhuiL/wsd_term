import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import app from '../src/app.js'
import { setupTestDatabase, login } from './helpers/testDatabase.js'

let testDatabase
let adminToken
let userToken

beforeAll(async () => {
  testDatabase = setupTestDatabase()
  await request(app).post('/api/auth/register').send({
    username: 'member-books', password: 'member-password', name: '도서 회원'
  })
  userToken = await login(request(app), 'member-books', 'member-password')
  adminToken = await login(request(app), 'admin', 'admin-password')
})

afterAll(() => testDatabase.cleanup())

describe('T10 도서 CRUD', () => {
  it('creates, reads, and updates a book as ADMIN', async () => {
    const created = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'CRUD 도서', author: '테스트 저자', totalCount: 3 })
    const id = created.body.book.id

    const detail = await request(app).get(`/api/books/${id}`)
    const updated = await request(app)
      .patch(`/api/books/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: '수정된 도서', totalCount: 5 })

    expect(created.status).toBe(201)
    expect(detail.status).toBe(200)
    expect(updated.status).toBe(200)
    expect(updated.body.book.title).toBe('수정된 도서')
    expect(updated.body.book.available_count).toBe(5)
  })

  it('rejects invalid input and preserves the previous book', async () => {
    const created = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: '검증 도서', author: '저자', totalCount: 2 })
    const id = created.body.book.id

    const invalid = await request(app)
      .patch(`/api/books/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ totalCount: -1 })
    const detail = await request(app).get(`/api/books/${id}`)

    expect(invalid.status).toBe(400)
    expect(detail.body.book.total_count).toBe(2)
    expect(detail.body.book.available_count).toBe(2)
  })

  it('preserves borrowed quantity when increasing total inventory', async () => {
    const created = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: '대여 수량 도서', author: '저자', totalCount: 2 })
    const id = created.body.book.id

    const memberLoan = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ bookId: id })
    await request(app)
      .patch(`/api/loans/${memberLoan.body.loan.id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)

    const updated = await request(app)
      .patch(`/api/books/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ totalCount: 4 })

    expect(updated.status).toBe(200)
    expect(updated.body.book.total_count).toBe(4)
    expect(updated.body.book.available_count).toBe(3)
  })

  it('soft deletes books and keeps them visible only to ADMIN', async () => {
    const created = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: '비활성 도서', author: '저자', totalCount: 1 })
    const id = created.body.book.id

    const deleted = await request(app).delete(`/api/books/${id}`).set('Authorization', `Bearer ${adminToken}`)
    const publicDetail = await request(app).get(`/api/books/${id}`)
    const adminDetail = await request(app).get(`/api/books/${id}`).set('Authorization', `Bearer ${adminToken}`)

    expect(deleted.status).toBe(200)
    expect(deleted.body.book.is_active).toBe(0)
    expect(publicDetail.status).toBe(404)
    expect(adminDetail.status).toBe(200)
  })
})
