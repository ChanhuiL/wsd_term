import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { closeDatabase, getDatabase } from '../../src/db/index.js'
import { schemaSql } from '../../src/db/schema.js'
import { seedDatabase } from '../../src/db/seed.js'

export function setupTestDatabase() {
  const databasePath = path.join(os.tmpdir(), `library-phase3-${Date.now()}-${Math.random()}.db`)
  process.env.DB_PATH = databasePath
  process.env.JWT_SECRET = 'phase3-test-secret'
  closeDatabase()

  const db = getDatabase()
  db.exec(schemaSql)
  seedDatabase(db, { adminPassword: 'admin-password' })

  return {
    db,
    databasePath,
    cleanup() {
      closeDatabase()
      fs.rmSync(databasePath, { force: true })
    }
  }
}

export async function login(request, username, password) {
  const response = await request.post('/api/auth/login').send({ username, password })
  return response.body.token
}
