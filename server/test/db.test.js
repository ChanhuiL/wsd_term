import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import { afterEach, describe, expect, it } from 'vitest'
import { schemaSql } from '../src/db/schema.js'
import { seedDatabase } from '../src/db/seed.js'

const databasePaths = []

afterEach(() => {
  for (const databasePath of databasePaths.splice(0)) {
    try {
      fs.rmSync(databasePath, { force: true })
    } catch {
      // 테스트 정리 실패는 다음 테스트에 영향을 주지 않도록 무시한다.
    }
  }
})

function createDatabase() {
  const databasePath = path.join(os.tmpdir(), `library-test-${Date.now()}-${Math.random()}.db`)
  databasePaths.push(databasePath)
  const db = new Database(databasePath)
  db.pragma('foreign_keys = ON')
  db.exec(schemaSql)
  return db
}

describe('SQLite schema and seed', () => {
  it('creates the required tables and seed data', () => {
    const db = createDatabase()

    seedDatabase(db, { adminPassword: 'test-password' })

    expect(db.prepare('SELECT username, role FROM users').get()).toEqual({ username: 'admin', role: 'ADMIN' })
    expect(db.prepare('SELECT COUNT(*) AS count FROM books').get().count).toBe(3)

    db.close()
  })

  it('rejects invalid role, status, and inventory values', () => {
    const db = createDatabase()

    expect(() => db.prepare(`INSERT INTO users (username, password_hash, name, role) VALUES ('u', 'h', '사용자', 'MANAGER')`).run()).toThrow()
    expect(() => db.prepare(`INSERT INTO books (title, author, total_count, available_count) VALUES ('책', '저자', 1, 2)`).run()).toThrow()
    expect(() => db.prepare(`INSERT INTO loans (user_id, book_id, status) VALUES (1, 1, 'UNKNOWN')`).run()).toThrow()

    db.close()
  })

  it('updates the seeded admin password when initialization is rerun', () => {
    const db = createDatabase()

    seedDatabase(db, { adminPassword: 'old-password' })
    seedDatabase(db, { adminPassword: 'new-password' })

    const admin = db.prepare('SELECT password_hash FROM users WHERE username = ?').get('admin')
    expect(bcrypt.compareSync('new-password', admin.password_hash)).toBe(true)
    expect(bcrypt.compareSync('old-password', admin.password_hash)).toBe(false)

    db.close()
  })

  it('prevents two active loans for the same user and book', () => {
    const db = createDatabase()
    seedDatabase(db, { adminPassword: 'test-password' })
    const user = db.prepare(`INSERT INTO users (username, password_hash, name) VALUES ('member', 'hash', '회원')`).run()
    const book = db.prepare('SELECT id FROM books LIMIT 1').get()

    db.prepare(`INSERT INTO loans (user_id, book_id, status) VALUES (?, ?, 'PENDING')`).run(user.lastInsertRowid, book.id)
    expect(() => db.prepare(`INSERT INTO loans (user_id, book_id, status) VALUES (?, ?, 'BORROWED')`).run(user.lastInsertRowid, book.id)).toThrow()

    db.close()
  })
})
