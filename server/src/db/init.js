import dotenv from 'dotenv'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Database from 'better-sqlite3'
import { schemaSql } from './schema.js'
import { seedDatabase } from './seed.js'

const currentFile = fileURLToPath(import.meta.url)
dotenv.config({ path: path.resolve(path.dirname(currentFile), '../../../.env') })

const databasePath = path.resolve(process.env.DB_PATH || './data/library.db')
fs.mkdirSync(path.dirname(databasePath), { recursive: true })

const db = new Database(databasePath)
db.pragma('foreign_keys = ON')
db.exec(schemaSql)
seedDatabase(db)
db.close()

console.log(`SQLite 데이터베이스를 초기화했습니다: ${databasePath}`)
