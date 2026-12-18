import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import authRoutes from './routes/auth.js'
import bookRoutes from './routes/books.js'
import loanRoutes from './routes/loans.js'
import { errorHandler } from './middleware/errorHandler.js'

const app = express()
const currentFile = fileURLToPath(import.meta.url)
const clientDistPath = path.resolve(path.dirname(currentFile), '../../client/dist')

app.disable('x-powered-by')
app.use(express.json({ limit: '100kb' }))

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

app.use('/api/auth', authRoutes)
app.use('/api/books', bookRoutes)
app.use('/api/loans', loanRoutes)

if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath))
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next()
    res.sendFile(path.join(clientDistPath, 'index.html'))
  })
}

app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ message: '요청한 API를 찾을 수 없습니다.' })
  next()
})

app.use(errorHandler)

export default app
