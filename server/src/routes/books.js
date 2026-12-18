import { Router } from 'express'
import { getDatabase } from '../db/index.js'
import { optionalAuth, requireAdmin, requireAuth } from '../middleware/auth.js'
import { AppError } from '../middleware/errorHandler.js'
import { createBook, deactivateBook, findBook, listBooks, updateBook } from '../services/bookService.js'

const router = Router()

function canIncludeInactive(req) {
  if (req.query.includeInactive !== 'true') return false
  if (req.user?.role !== 'ADMIN') throw new AppError(403, '관리자 권한이 필요합니다.')
  return true
}

router.get('/', optionalAuth, (req, res, next) => {
  try {
    res.json({ books: listBooks(getDatabase(), { includeInactive: canIncludeInactive(req) }) })
  } catch (error) {
    next(error)
  }
})

router.get('/:id', optionalAuth, (req, res, next) => {
  try {
    const includeInactive = req.user?.role === 'ADMIN'
    res.json({ book: findBook(getDatabase(), req.params.id, { includeInactive }) })
  } catch (error) {
    next(error)
  }
})

router.post('/', requireAuth, requireAdmin, (req, res, next) => {
  try {
    res.status(201).json({ book: createBook(getDatabase(), req.body) })
  } catch (error) {
    next(error)
  }
})

router.patch('/:id', requireAuth, requireAdmin, (req, res, next) => {
  try {
    res.json({ book: updateBook(getDatabase(), req.params.id, req.body) })
  } catch (error) {
    next(error)
  }
})

router.delete('/:id', requireAuth, requireAdmin, (req, res, next) => {
  try {
    res.json({ book: deactivateBook(getDatabase(), req.params.id) })
  } catch (error) {
    next(error)
  }
})

export default router
