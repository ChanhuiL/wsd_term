import fs from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'

let database

export function getDatabase() {
  if (!database) {
    const databasePath = path.resolve(process.env.DB_PATH || './data/library.db')
    fs.mkdirSync(path.dirname(databasePath), { recursive: true })
    database = new Database(databasePath)
    database.pragma('foreign_keys = ON')
  }

  return database
}

export function closeDatabase() {
  if (database) {
    database.close()
    database = undefined
  }
}
