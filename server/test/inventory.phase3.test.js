import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import app from '../src/app.js'
import { setupTestDatabase, login } from './helpers/testDatabase.js'

let testDatabase
let userToken
let otherUserToken
let adminToken

beforeAll(async () => {
  testDatabase = setupTestDatabase()
  await request(app).post('/api/auth/register').send({
    username: 'member-inventory', password: 'member-password', name: '재고 회원'
  })
  await request(app).post('/api/auth/register').send({
    username: 'other-inventory', password: 'other-password', name: '재고 다른 회원'
  })
  userToken = await login(request(app), 'member-inventory', 'member-password')
  otherUserToken = await login(request(app), 'other-inventory', 'other-password')
  adminToken = await login(request(app), 'admin', 'admin-password')
})

afterAll(() => testDatabase.cleanup())

describe('T12 재고 일관성 및 롤백', () => {
  it('rolls back loan status when inventory decrement fails', async () => {
    const created = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: '승인 롤백 도서', author: '저자', totalCount: 1 })
    const bookId = created.body.book.id
    const loan = await request(app).post('/api/loans').set('Authorization', `Bearer ${userToken}`).send({ bookId })

    testDatabase.db.exec(`
      CREATE TRIGGER fail_book_decrement
      BEFORE UPDATE OF available_count ON books
      WHEN NEW.available_count < OLD.available_count
      BEGIN SELECT RAISE(ABORT, 'forced decrement failure'); END;
    `)
    const failed = await request(app).patch(`/api/loans/${loan.body.loan.id}/approve`).set('Authorization', `Bearer ${adminToken}`)
    testDatabase.db.exec('DROP TRIGGER fail_book_decrement')

    const storedLoan = testDatabase.db.prepare('SELECT status, borrowed_at, due_at FROM loans WHERE id = ?').get(loan.body.loan.id)
    const storedBook = testDatabase.db.prepare('SELECT available_count FROM books WHERE id = ?').get(bookId)
    expect(failed.status).toBe(500)
    expect(storedLoan).toEqual({ status: 'PENDING', borrowed_at: null, due_at: null })
    expect(storedBook.available_count).toBe(1)
  })

  it('rolls back inventory when loan return update fails', async () => {
    const created = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: '반납 롤백 도서', author: '저자', totalCount: 1 })
    const bookId = created.body.book.id
    const loan = await request(app).post('/api/loans').set('Authorization', `Bearer ${userToken}`).send({ bookId })
    await request(app).patch(`/api/loans/${loan.body.loan.id}/approve`).set('Authorization', `Bearer ${adminToken}`)

    testDatabase.db.exec(`
      CREATE TRIGGER fail_book_increment
      BEFORE UPDATE OF available_count ON books
      WHEN NEW.available_count > OLD.available_count
      BEGIN SELECT RAISE(ABORT, 'forced increment failure'); END;
    `)
    const failed = await request(app).patch(`/api/loans/${loan.body.loan.id}/return`).set('Authorization', `Bearer ${adminToken}`)
    testDatabase.db.exec('DROP TRIGGER fail_book_increment')

    const storedLoan = testDatabase.db.prepare('SELECT status, returned_at FROM loans WHERE id = ?').get(loan.body.loan.id)
    const storedBook = testDatabase.db.prepare('SELECT available_count FROM books WHERE id = ?').get(bookId)
    expect(failed.status).toBe(500)
    expect(storedLoan.status).toBe('BORROWED')
    expect(storedLoan.returned_at).toBeNull()
    expect(storedBook.available_count).toBe(0)
  })

  it('keeps inventory non-negative when two users compete for one copy', async () => {
    const created = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: '재고 경쟁 도서', author: '저자', totalCount: 1 })
    const bookId = created.body.book.id
    const first = await request(app).post('/api/loans').set('Authorization', `Bearer ${userToken}`).send({ bookId })
    const second = await request(app).post('/api/loans').set('Authorization', `Bearer ${otherUserToken}`).send({ bookId })

    const approved = await request(app).patch(`/api/loans/${first.body.loan.id}/approve`).set('Authorization', `Bearer ${adminToken}`)
    const rejectedByInventory = await request(app).patch(`/api/loans/${second.body.loan.id}/approve`).set('Authorization', `Bearer ${adminToken}`)
    const storedBook = testDatabase.db.prepare('SELECT available_count, total_count FROM books WHERE id = ?').get(bookId)
    const storedSecondLoan = testDatabase.db.prepare('SELECT status FROM loans WHERE id = ?').get(second.body.loan.id)

    expect(approved.status).toBe(200)
    expect(rejectedByInventory.status).toBe(409)
    expect(storedBook.available_count).toBe(0)
    expect(storedBook.available_count).toBeLessThanOrEqual(storedBook.total_count)
    expect(storedSecondLoan.status).toBe('PENDING')
  })
})
