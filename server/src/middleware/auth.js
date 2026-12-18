import jwt from 'jsonwebtoken'
import { AppError } from './errorHandler.js'

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw new AppError(500, 'JWT_SECRET 환경변수가 설정되지 않았습니다.')
  }
  return process.env.JWT_SECRET
}

export function createToken(user) {
  return jwt.sign(
    { username: user.username, name: user.name, role: user.role },
    getJwtSecret(),
    { subject: String(user.id), expiresIn: '10m' }
  )
}

export function optionalAuth(req, _res, next) {
  const header = req.get('Authorization')
  if (!header) return next()

  const [scheme, token] = header.split(' ')
  if (scheme !== 'Bearer' || !token) return next()

  try {
    req.user = jwt.verify(token, getJwtSecret())
  } catch {
    // 공개 API에서는 잘못된 토큰을 비로그인 요청으로 처리한다.
  }
  next()
}

export function requireAuth(req, _res, next) {
  const header = req.get('Authorization')
  const [scheme, token] = header ? header.split(' ') : []

  if (scheme !== 'Bearer' || !token) {
    return next(new AppError(401, '로그인이 필요합니다.'))
  }

  try {
    req.user = jwt.verify(token, getJwtSecret())
    return next()
  } catch {
    return next(new AppError(401, '유효하지 않거나 만료된 인증 토큰입니다.'))
  }
}

export function requireAdmin(req, _res, next) {
  if (req.user?.role !== 'ADMIN') {
    return next(new AppError(403, '관리자 권한이 필요합니다.'))
  }
  next()
}
