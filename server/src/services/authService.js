import bcrypt from 'bcryptjs'
import { AppError } from '../middleware/errorHandler.js'
import { createToken } from '../middleware/auth.js'

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role
  }
}

export function registerUser(db, { username, password, name }) {
  if (!username?.trim() || !password || !name?.trim()) {
    throw new AppError(400, '아이디, 비밀번호, 이름을 입력해주세요.')
  }
  if (password.length < 8) {
    throw new AppError(400, '비밀번호는 8자 이상이어야 합니다.')
  }

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username.trim())
  if (existing) throw new AppError(409, '이미 사용 중인 아이디입니다.')

  const result = db.prepare(`
    INSERT INTO users (username, password_hash, name, role)
    VALUES (?, ?, ?, 'USER')
  `).run(username.trim(), bcrypt.hashSync(password, 12), name.trim())

  const user = db.prepare('SELECT id, username, name, role FROM users WHERE id = ?').get(result.lastInsertRowid)
  return { user: publicUser(user), token: createToken(user) }
}

export function loginUser(db, { username, password }) {
  if (!username?.trim() || !password) {
    throw new AppError(400, '아이디와 비밀번호를 입력해주세요.')
  }

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username.trim())
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    throw new AppError(401, '아이디 또는 비밀번호가 올바르지 않습니다.')
  }

  return { user: publicUser(user), token: createToken(user) }
}
