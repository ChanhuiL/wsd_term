import { Router } from 'express'
import { getDatabase } from '../db/index.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'
import { AppError } from '../middleware/errorHandler.js'
import { createLoan, approveLoan, cancelLoan, listAllLoans, listMyLoans, rejectLoan, returnLoan } from '../services/loanService.js'

const router = Router()

router.post('/', requireAuth, (req, res, next) => {
  try {
    if (req.user.role !== 'USER') {
      return next(new AppError(403, '일반 회원만 대여 신청을 할 수 있습니다.'))
    }
    res.status(201).json({ loan: createLoan(getDatabase(), Number(req.user.sub), Number(req.body.bookId)) })
  } catch (error) {
    next(error)
  }
})

router.get('/me', requireAuth, (req, res, next) => {
  try {
    res.json({ loans: listMyLoans(getDatabase(), Number(req.user.sub)) })
  } catch (error) {
    next(error)
  }
})

router.get('/', requireAuth, requireAdmin, (req, res, next) => {
  try {
    res.json({ loans: listAllLoans(getDatabase()) })
  } catch (error) {
    next(error)
  }
})

router.patch('/:id/approve', requireAuth, requireAdmin, (req, res, next) => {
  try {
    res.json({ loan: approveLoan(getDatabase(), req.params.id) })
  } catch (error) {
    next(error)
  }
})

router.patch('/:id/reject', requireAuth, requireAdmin, (req, res, next) => {
  try {
    res.json({ loan: rejectLoan(getDatabase(), req.params.id) })
  } catch (error) {
    next(error)
  }
})

router.patch('/:id/cancel', requireAuth, (req, res, next) => {
  try {
    res.json({ loan: cancelLoan(getDatabase(), req.params.id, Number(req.user.sub)) })
  } catch (error) {
    next(error)
  }
})

router.patch('/:id/return', requireAuth, requireAdmin, (req, res, next) => {
  try {
    res.json({ loan: returnLoan(getDatabase(), req.params.id) })
  } catch (error) {
    next(error)
  }
})

export default router
