import request from 'supertest'
import jwt from 'jsonwebtoken'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import app from '../src/app.js'
import { setupTestDatabase, login } from './helpers/testDatabase.js'

let testDatabase
let userToken
let adminToken

beforeAll(async () => {
  testDatabase = setupTestDatabase()
  await request(app).post('/api/auth/register').send({
    username: 'member-auth', password: 'member-password', name: '인증 회원'
  })
  userToken = await login(request(app), 'member-auth', 'member-password')
  adminToken = await login(request(app), 'admin', 'admin-password')
})

afterAll(() => testDatabase.cleanup())

describe('T09 인증 및 권한', () => {
  it('requires authentication for protected endpoints', async () => {
    const response = await request(app).get('/api/auth/me')
    expect(response.status).toBe(401)
    expect(response.body).toEqual({ message: '로그인이 필요합니다.' })
  })

  it('rejects malformed and invalid JWTs', async () => {
    const malformed = await request(app).get('/api/auth/me').set('Authorization', 'Basic token')
    const invalid = await request(app).get('/api/auth/me').set('Authorization', 'Bearer invalid-token')
    const expiredToken = jwt.sign({ username: 'member-auth', name: '인증 회원', role: 'USER' }, process.env.JWT_SECRET, {
      subject: '2', expiresIn: -1
    })
    const expired = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expiredToken}`)

    expect(malformed.status).toBe(401)
    expect(invalid.status).toBe(401)
    expect(expired.status).toBe(401)
  })

  it('allows the token owner to read /me without exposing a password hash', async () => {
    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${userToken}`)

    expect(response.status).toBe(200)
    expect(response.body.user.username).toBe('member-auth')
    expect(response.body.user.role).toBe('USER')
    expect(response.body.user).not.toHaveProperty('password_hash')
  })

  it('allows ADMIN-only actions only to ADMIN', async () => {
    const userResponse = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: '권한 테스트', author: '저자', totalCount: 1 })
    const adminResponse = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: '관리자 테스트', author: '저자', totalCount: 1 })

    expect(userResponse.status).toBe(403)
    expect(adminResponse.status).toBe(201)
  })
})
