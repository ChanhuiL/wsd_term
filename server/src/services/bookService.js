import { AppError } from '../middleware/errorHandler.js'

function validateBookInput({ title, author, totalCount }) {
  if (!title?.trim() || !author?.trim() || !Number.isInteger(totalCount) || totalCount < 0) {
    throw new AppError(400, '제목, 저자, 올바른 전체 수량을 입력해주세요.')
  }
}

export function listBooks(db, { includeInactive = false } = {}) {
  const query = includeInactive
    ? 'SELECT * FROM books ORDER BY id DESC'
    : 'SELECT * FROM books WHERE is_active = 1 ORDER BY id DESC'
  return db.prepare(query).all()
}

export function findBook(db, id, { includeInactive = false } = {}) {
  const query = includeInactive
    ? 'SELECT * FROM books WHERE id = ?'
    : 'SELECT * FROM books WHERE id = ? AND is_active = 1'
  const book = db.prepare(query).get(id)
  if (!book) throw new AppError(404, '도서를 찾을 수 없습니다.')
  return book
}

export function createBook(db, input) {
  const totalCount = Number(input.totalCount)
  validateBookInput({ ...input, totalCount })

  const result = db.prepare(`
    INSERT INTO books (title, author, total_count, available_count)
    VALUES (?, ?, ?, ?)
  `).run(input.title.trim(), input.author.trim(), totalCount, totalCount)

  return db.prepare('SELECT * FROM books WHERE id = ?').get(result.lastInsertRowid)
}

export function updateBook(db, id, input) {
  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(id)
  if (!book) throw new AppError(404, '도서를 찾을 수 없습니다.')

  const title = input.title === undefined ? book.title : input.title
  const author = input.author === undefined ? book.author : input.author
  const totalCount = input.totalCount === undefined ? book.total_count : Number(input.totalCount)
  validateBookInput({ title, author, totalCount })

  const borrowedCount = book.total_count - book.available_count
  if (totalCount < borrowedCount) {
    throw new AppError(409, '현재 대여 중인 수량보다 적게 수정할 수 없습니다.')
  }

  db.prepare(`
    UPDATE books
    SET title = ?, author = ?, total_count = ?, available_count = ?
    WHERE id = ?
  `).run(title.trim(), author.trim(), totalCount, totalCount - borrowedCount, id)

  return db.prepare('SELECT * FROM books WHERE id = ?').get(id)
}

export function deactivateBook(db, id) {
  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(id)
  if (!book) throw new AppError(404, '도서를 찾을 수 없습니다.')

  db.prepare('UPDATE books SET is_active = 0 WHERE id = ?').run(id)
  return db.prepare('SELECT * FROM books WHERE id = ?').get(id)
}
