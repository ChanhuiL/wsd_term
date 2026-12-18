import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import app from '../src/app.js'
import { setupTestDatabase, login } from './helpers/testDatabase.js'

let testDatabase
let userToken
let otherUserToken
let adminToken
let bookId

beforeAll(async () => {
  testDatabase = setupTestDatabase()
  await request(app).post('/api/auth/register').send({
    username: 'member-loans', password: 'member-password', name: '대여 회원'
  })
  await request(app).post('/api/auth/register').send({
    username: 'other-loans', password: 'other-password', name: '다른 회원'
  })
  userToken = await login(request(app), 'member-loans', 'member-password')
  otherUserToken = await login(request(app), 'other-loans', 'other-password')
  adminToken = await login(request(app), 'admin', 'admin-password')
  const books = await request(app).get('/api/books')
  bookId = books.body.books.find((book) => book.title === '데미안').id
})

afterAll(() => testDatabase.cleanup())

describe('T11 대여 상태전이 및 중복 요청', () => {
  it('prevents duplicate active requests and other users from cancelling', async () => {
    const first = await request(app).post('/api/loans').set('Authorization', `Bearer ${userToken}`).send({ bookId })
    const duplicate = await request(app).post('/api/loans').set('Authorization', `Bearer ${userToken}`).send({ bookId })
    const otherCancel = await request(app).patch(`/api/loans/${first.body.loan.id}/cancel`).set('Authorization', `Bearer ${otherUserToken}`)

    expect(first.status).toBe(201)
    expect(duplicate.status).toBe(409)
    expect(otherCancel.status).toBe(403)
  })

  it('allows only the specified forward state transitions', async () => {
    const first = await request(app).post('/api/loans').set('Authorization', `Bearer ${otherUserToken}`).send({ bookId })
    const cancelled = await request(app).patch(`/api/loans/${first.body.loan.id}/cancel`).set('Authorization', `Bearer ${otherUserToken}`)
    const approveCancelled = await request(app).patch(`/api/loans/${first.body.loan.id}/approve`).set('Authorization', `Bearer ${adminToken}`)

    const approved = await request(app).patch(`/api/loans/${(await request(app).get('/api/loans/me').set('Authorization', `Bearer ${userToken}`)).body.loans[0].id}/approve`).set('Authorization', `Bearer ${adminToken}`)
    const approveAgain = await request(app).patch(`/api/loans/${approved.body.loan.id}/approve`).set('Authorization', `Bearer ${adminToken}`)
    const returned = await request(app).patch(`/api/loans/${approved.body.loan.id}/return`).set('Authorization', `Bearer ${adminToken}`)
    const returnAgain = await request(app).patch(`/api/loans/${approved.body.loan.id}/return`).set('Authorization', `Bearer ${adminToken}`)

    expect(cancelled.status).toBe(200)
    expect(approveCancelled.status).toBe(409)
    expect(approved.status).toBe(200)
    expect(approveAgain.status).toBe(409)
    expect(returned.status).toBe(200)
    expect(returnAgain.status).toBe(409)
  })

  it('does not allow ADMIN to create a loan', async () => {
    const response = await request(app).post('/api/loans').set('Authorization', `Bearer ${adminToken}`).send({ bookId })
    expect(response.status).toBe(403)
  })
})
