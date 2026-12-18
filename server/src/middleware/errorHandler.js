export class AppError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function errorHandler(error, _req, res, _next) {
  if (error instanceof AppError) {
    return res.status(error.status).json({ message: error.message })
  }

  if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({ message: '이미 사용 중인 값입니다.' })
  }

  console.error(error)
  return res.status(500).json({ message: '서버 오류가 발생했습니다.' })
}
