import bcrypt from 'bcryptjs'

const ADMIN_USERNAME = 'admin'
const ADMIN_NAME = '도서관 관리자'

export function seedDatabase(db, { adminPassword = process.env.ADMIN_PASSWORD } = {}) {
  if (!adminPassword) {
    throw new Error('ADMIN_PASSWORD 환경변수가 필요합니다.')
  }

  const upsertAdmin = db.prepare(`
    INSERT INTO users (username, password_hash, name, role)
    VALUES (?, ?, ?, 'ADMIN')
    ON CONFLICT(username) DO UPDATE SET
      password_hash = excluded.password_hash,
      name = excluded.name,
      role = 'ADMIN'
  `)
  upsertAdmin.run(ADMIN_USERNAME, bcrypt.hashSync(adminPassword, 12), ADMIN_NAME)

  const insertBook = db.prepare(`
    INSERT INTO books (title, author, total_count, available_count, is_active)
    SELECT ?, ?, ?, ?, 1
    WHERE NOT EXISTS (SELECT 1 FROM books WHERE title = ? AND author = ?)
  `)

  const books = [
    ['데미안', '헤르만 헤세', 3],
    ['모순', '양귀자', 2],
    ['클린 코드', '로버트 C. 마틴', 2]
  ]

  for (const [title, author, totalCount] of books) {
    insertBook.run(title, author, totalCount, totalCount, title, author)
  }
}
