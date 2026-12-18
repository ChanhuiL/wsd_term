import { Router } from 'express'
import { getDatabase } from '../db/index.js'
import { requireAuth } from '../middleware/auth.js'
import { loginUser, registerUser } from '../services/authService.js'

const router = Router()

router.post('/register', (req, res, next) => {
  try {
    res.status(201).json(registerUser(getDatabase(), req.body))
  } catch (error) {
    next(error)
  }
})

router.post('/login', (req, res, next) => {
  try {
    res.json(loginUser(getDatabase(), req.body))
  } catch (error) {
    next(error)
  }
})

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: {
    id: Number(req.user.sub),
    username: req.user.username,
    name: req.user.name,
    role: req.user.role
  } })
})

export default router
