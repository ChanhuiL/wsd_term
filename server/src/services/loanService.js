import { AppError } from '../middleware/errorHandler.js'

function findActiveDuplicate(db, userId, bookId, excludedLoanId = null) {
  const exclusion = excludedLoanId === null ? '' : ' AND id != ?'
  const params = excludedLoanId === null ? [userId, bookId] : [userId, bookId, excludedLoanId]
  return db.prepare(`
    SELECT id FROM loans
    WHERE user_id = ? AND book_id = ?
      AND status IN ('PENDING', 'BORROWED')${exclusion}
  `).get(...params)
}

export function createLoan(db, userId, bookId) {
  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(bookId)
  if (!book || book.is_active !== 1) throw new AppError(404, '대여할 수 있는 도서를 찾을 수 없습니다.')
  if (findActiveDuplicate(db, userId, bookId)) {
    throw new AppError(409, '동일 도서의 대여 신청 또는 대여가 이미 있습니다.')
  }

  const result = db.prepare(`
    INSERT INTO loans (user_id, book_id, status)
    VALUES (?, ?, 'PENDING')
  `).run(userId, bookId)
  return getLoan(db, result.lastInsertRowid)
}

export function getLoan(db, id) {
  return db.prepare(`
    SELECT loans.*, users.username, users.name AS user_name,
           books.title, books.author
    FROM loans
    JOIN users ON users.id = loans.user_id
    JOIN books ON books.id = loans.book_id
    WHERE loans.id = ?
  `).get(id)
}

export function listMyLoans(db, userId) {
  return db.prepare(`
    SELECT loans.*, books.title, books.author
    FROM loans
    JOIN books ON books.id = loans.book_id
    WHERE loans.user_id = ?
    ORDER BY loans.requested_at DESC, loans.id DESC
  `).all(userId)
}

export function listAllLoans(db) {
  return db.prepare(`
    SELECT loans.*, users.username, users.name AS user_name,
           books.title, books.author
    FROM loans
    JOIN users ON users.id = loans.user_id
    JOIN books ON books.id = loans.book_id
    ORDER BY loans.requested_at DESC, loans.id DESC
  `).all()
}

export function approveLoan(db, loanId) {
  const transaction = db.transaction(() => {
    const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(loanId)
    if (!loan) throw new AppError(404, '대여 신청을 찾을 수 없습니다.')
    if (loan.status !== 'PENDING') throw new AppError(409, '승인할 수 없는 대여 상태입니다.')

    const book = db.prepare('SELECT * FROM books WHERE id = ?').get(loan.book_id)
    if (!book || book.is_active !== 1) throw new AppError(409, '비활성 도서는 승인할 수 없습니다.')
    if (book.available_count < 1) throw new AppError(409, '현재 대여 가능한 재고가 없습니다.')
    if (findActiveDuplicate(db, loan.user_id, loan.book_id, loan.id)) {
      throw new AppError(409, '동일 회원의 활성 대여가 이미 있습니다.')
    }

    const borrowedAt = new Date()
    const dueAt = new Date(borrowedAt.getTime() + 14 * 24 * 60 * 60 * 1000)
    const loanUpdate = db.prepare(`
      UPDATE loans
      SET status = 'BORROWED', borrowed_at = ?, due_at = ?
      WHERE id = ? AND status = 'PENDING'
    `).run(borrowedAt.toISOString(), dueAt.toISOString(), loan.id)
    if (loanUpdate.changes !== 1) throw new AppError(409, '대여 상태가 변경되어 승인할 수 없습니다.')

    const result = db.prepare(`
      UPDATE books SET available_count = available_count - 1
      WHERE id = ? AND is_active = 1 AND available_count > 0
    `).run(loan.book_id)
    if (result.changes !== 1) throw new AppError(409, '재고가 변경되어 승인할 수 없습니다.')

    return getLoan(db, loan.id)
  })

  return transaction()
}

export function rejectLoan(db, loanId) {
  const result = db.prepare(`
    UPDATE loans SET status = 'REJECTED'
    WHERE id = ? AND status = 'PENDING'
  `).run(loanId)
  if (result.changes !== 1) {
    const loan = db.prepare('SELECT id FROM loans WHERE id = ?').get(loanId)
    if (!loan) throw new AppError(404, '대여 신청을 찾을 수 없습니다.')
    throw new AppError(409, '거절할 수 없는 대여 상태입니다.')
  }
  return getLoan(db, loanId)
}

export function cancelLoan(db, loanId, userId) {
  const result = db.prepare(`
    UPDATE loans SET status = 'CANCELLED'
    WHERE id = ? AND user_id = ? AND status = 'PENDING'
  `).run(loanId, userId)
  if (result.changes !== 1) {
    const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(loanId)
    if (!loan) throw new AppError(404, '대여 신청을 찾을 수 없습니다.')
    if (loan.user_id !== userId) throw new AppError(403, '본인의 대여 신청만 취소할 수 있습니다.')
    throw new AppError(409, '취소할 수 없는 대여 상태입니다.')
  }
  return getLoan(db, loanId)
}

export function returnLoan(db, loanId) {
  const transaction = db.transaction(() => {
    const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(loanId)
    if (!loan) throw new AppError(404, '대여 내역을 찾을 수 없습니다.')
    if (loan.status !== 'BORROWED') throw new AppError(409, '반납할 수 없는 대여 상태입니다.')

    const result = db.prepare(`
      UPDATE books SET available_count = available_count + 1
      WHERE id = ? AND available_count < total_count
    `).run(loan.book_id)
    if (result.changes !== 1) throw new AppError(409, '재고 상태가 올바르지 않아 반납할 수 없습니다.')

    const loanUpdate = db.prepare(`
      UPDATE loans SET status = 'RETURNED', returned_at = ?
      WHERE id = ? AND status = 'BORROWED'
    `).run(new Date().toISOString(), loan.id)
    if (loanUpdate.changes !== 1) throw new AppError(409, '대여 상태가 변경되어 반납할 수 없습니다.')

    return getLoan(db, loan.id)
  })

  return transaction()
}
