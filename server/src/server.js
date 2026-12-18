import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import app from './app.js'

const currentFile = fileURLToPath(import.meta.url)
dotenv.config({ path: path.resolve(path.dirname(currentFile), '../../.env') })

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET 환경변수가 필요합니다.')
}

const port = Number(process.env.PORT || 3000)
const host = process.env.HOST || 3000

app.listen(port, host, () => {
  console.log(`서버가 ${port}번 포트에서 실행 중입니다.`)
})
