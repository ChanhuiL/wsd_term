import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from '../src/app.js'

describe('server health check', () => {
  it('returns a healthy response', async () => {
    const response = await request(app).get('/api/health')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ ok: true })
  })

  it('serves the Vue app for browser routes when a production build exists', async () => {
    const response = await request(app).get('/books')

    expect(response.status).toBe(200)
    expect(response.type).toBe('text/html')
    expect(response.text).toContain('<div id="app"></div>')
  })

  it('returns a JSON 404 for unknown API routes', async () => {
    const response = await request(app).get('/api/not-found')

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ message: '요청한 API를 찾을 수 없습니다.' })
  })
})
