import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import app from '../src/app.js'
import { closeDatabase, getDatabase } from '../src/db/index.js'
import { schemaSql } from '../src/db/schema.js'
import { seedDatabase } from '../src/db/seed.js'

const databasePath = path.join(os.tmpdir(), `library-api-${Date.now()}-${Math.random()}.db`)
process.env.DB_PATH = databasePath
process.env.JWT_SECRET = 'test-jwt-secret'

let userToken
let adminToken
let bookId
let loanId

beforeAll(() => {
  const db = getDatabase()
  db.exec(schemaSql)
  seedDatabase(db, { adminPassword: 'admin-password' })
})

afterAll(() => {
  closeDatabase()
  fs.rmSync(databasePath, { force: true })
})

describe('Phase 2 backend APIs', () => {
  it('registers a USER and logs in USER and ADMIN', async () => {
    const register = await request(app).post('/api/auth/register').send({
      username: 'member1',
      password: 'member-password',
      name: '도서관 회원'
    })
    expect(register.status).toBe(201)
    expect(register.body.user.role).toBe('USER')
    expect(register.body.user).not.toHaveProperty('password_hash')

    const userLogin = await request(app).post('/api/auth/login').send({
      username: 'member1',
      password: 'member-password'
    })
    userToken = userLogin.body.token
    expect(userLogin.status).toBe(200)
    expect(userToken).toBeTruthy()

    const adminLogin = await request(app).post('/api/auth/login').send({
      username: 'admin',
      password: 'admin-password'
    })
    adminToken = adminLogin.body.token
    expect(adminLogin.status).toBe(200)
    expect(adminLogin.body.user.role).toBe('ADMIN')
  })

  it('enforces authentication and ADMIN-only book management', async () => {
    const unauthenticated = await request(app).post('/api/books').send({ title: '책', author: '저자', totalCount: 1 })
    expect(unauthenticated.status).toBe(401)

    const userResponse = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: '책', author: '저자', totalCount: 1 })
    expect(userResponse.status).toBe(403)

    const adminResponse = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: '자료구조', author: '저자', totalCount: 2 })
    expect(adminResponse.status).toBe(201)
    bookId = adminResponse.body.book.id
  })

  it('creates a pending loan without changing inventory and blocks duplicates', async () => {
    const books = await request(app).get('/api/books')
    const seededBook = books.body.books.find((book) => book.title === '데미안')
    const before = seededBook.available_count

    const response = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ bookId: seededBook.id })
    loanId = response.body.loan.id

    expect(response.status).toBe(201)
    expect(response.body.loan.status).toBe('PENDING')

    const after = await request(app).get(`/api/books/${seededBook.id}`)
    expect(after.body.book.available_count).toBe(before)

    const duplicate = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ bookId: seededBook.id })
    expect(duplicate.status).toBe(409)
  })

  it('cancels only pending own loans and lets ADMIN reject pending loans', async () => {
    const books = await request(app).get('/api/books')
    const cancelBook = books.body.books.find((book) => book.title === '모순')
    const cancelRequest = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ bookId: cancelBook.id })
    const cancelId = cancelRequest.body.loan.id

    const cancelled = await request(app)
      .patch(`/api/loans/${cancelId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`)
    expect(cancelled.status).toBe(200)
    expect(cancelled.body.loan.status).toBe('CANCELLED')

    const rejectBook = books.body.books.find((book) => book.title === '클린 코드')
    const rejectRequest = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ bookId: rejectBook.id })
    const rejectId = rejectRequest.body.loan.id

    const rejected = await request(app)
      .patch(`/api/loans/${rejectId}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
    expect(rejected.status).toBe(200)
    expect(rejected.body.loan.status).toBe('REJECTED')
  })

  it('approves, rejects invalid transitions, and returns with inventory transaction', async () => {
    const approved = await request(app)
      .patch(`/api/loans/${loanId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
    expect(approved.status).toBe(200)
    expect(approved.body.loan.status).toBe('BORROWED')
    expect(approved.body.loan.due_at).toBeTruthy()

    const cancelBorrowed = await request(app)
      .patch(`/api/loans/${loanId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`)
    expect(cancelBorrowed.status).toBe(409)

    const returned = await request(app)
      .patch(`/api/loans/${loanId}/return`)
      .set('Authorization', `Bearer ${adminToken}`)
    expect(returned.status).toBe(200)
    expect(returned.body.loan.status).toBe('RETURNED')

    const repeatedReturn = await request(app)
      .patch(`/api/loans/${loanId}/return`)
      .set('Authorization', `Bearer ${adminToken}`)
    expect(repeatedReturn.status).toBe(409)
  })

  it('allows ADMIN to see inactive books while public users see active books only', async () => {
    const deactivated = await request(app)
      .delete(`/api/books/${bookId}`)
      .set('Authorization', `Bearer ${adminToken}`)
    expect(deactivated.status).toBe(200)
    expect(deactivated.body.book.is_active).toBe(0)

    const publicList = await request(app).get('/api/books')
    expect(publicList.body.books.some((book) => book.id === bookId)).toBe(false)

    const adminList = await request(app)
      .get('/api/books?includeInactive=true')
      .set('Authorization', `Bearer ${adminToken}`)
    expect(adminList.body.books.some((book) => book.id === bookId)).toBe(true)
  })
})
