import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth'
import adminRoutes from './routes/admin'
import guruRoutes from './routes/guru'
import siswaRoutes from './routes/siswa'
import kelasRoutes from './routes/kelas'
import userRoutes from './routes/users'
import presensiRoutes from './routes/presensi'
import qrRoutes from './routes/qr'
import laporanRoutes from './routes/laporan'
import jamPresensiRoutes from './routes/jamPresensi'
import profilRoutes from './routes/profil'
import helmet from 'helmet'
import compression from 'compression'
import rateLimit from 'express-rate-limit'
import prisma from './lib/prisma'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
app.disable('etag')
const PORT = process.env.PORT || 3001

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set in environment variables')
}
if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is not set in environment variables')
}

// Warn if JWT_SECRET looks like the default dev secret in production
if (process.env.NODE_ENV === 'production') {
  const defaultPrefix = 'sk-secure-a8f2'
  if ((process.env.JWT_SECRET || '').startsWith(defaultPrefix)) {
    console.warn('[!] JWT_SECRET masih menggunakan nilai default development. Set JWT_SECRET env var dengan kunci acak untuk production.')
  }
  if (!process.env.VITE_FRONTEND_URL || process.env.VITE_FRONTEND_URL.includes('localhost')) {
    console.warn('[!] VITE_FRONTEND_URL tidak dikonfigurasi untuk production. CORS hanya mengizinkan localhost.')
  }
}

// CORS: support multiple origins via comma-separated VITE_FRONTEND_URL
const FRONTEND_URLS = (process.env.VITE_FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean)

app.use(cors({
  origin: FRONTEND_URLS,
  credentials: true,
}))

app.use(helmet({ crossOriginResourcePolicy: false }))
app.use(compression())

app.use(express.json({ limit: '10mb' }))

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { success: false, error: 'Too many requests, please try again later' },
})

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, error: 'Too many login attempts, please try again later' },
})

const presensiScannerLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 60,
  message: { success: false, error: 'Terlalu banyak scan, coba lagi dalam 1 menit' },
})

app.use(globalLimiter)
app.use('/api/auth', authRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/guru', guruRoutes)
app.use('/api/siswa', siswaRoutes)
app.use('/api/kelas', kelasRoutes)
app.use('/api/users', userRoutes)
app.use('/api/presensi', presensiScannerLimiter, presensiRoutes)
app.use('/api/qr', qrRoutes)
app.use('/api/laporan', laporanRoutes)
app.use('/api/pengaturan/jam', jamPresensiRoutes)
app.use('/api/profil', profilRoutes)

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Serve built frontend in production
if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '../dist')
  app.use(express.static(distPath))
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(distPath, 'index.html'))
    }
  })
}

app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  // Neon suspend/resume: return 503 with Retry-After instead of generic 500
  if (isNeonError(err)) {
    console.warn('[db] Neon connection error on request', req.method, req.path, '—', err.message)
    res.setHeader('Retry-After', '5')
    res.status(503).json({
      success: false,
      error: 'Database sedang bangun dari sleep mode, coba lagi dalam beberapa detik.',
    })
    return
  }
  console.error('Server error:', err)
  const message = process.env.NODE_ENV === 'production' ? 'Terjadi kesalahan server' : err.message
  res.status(500).json({ success: false, error: message || 'Terjadi kesalahan server' })
})

function isNeonError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const msg = String((err as { message?: string }).message ?? '')
  return (
    msg.includes('terminating connection due to administrator command') ||
    msg.includes('57P01') ||
    msg.includes("Can't reach database server") ||
    msg.includes('Connection refused')
  )
}

const server = app.listen(PORT, async () => {
  // Warm up the connection pool on startup so the first request doesn't hit
  // a Neon cold-start. If the DB is still waking up we retry a few times.
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      await prisma.$queryRaw`SELECT 1`
      console.log(`SIKHA Server running on http://localhost:${PORT}`)
      break
    } catch (err: any) {
      if (attempt < 5) {
        console.warn(`[db] Connection attempt ${attempt} failed — retrying in 3s... (${err?.message})`)
        await new Promise(r => setTimeout(r, 3000))
      } else {
        console.error('[db] Could not connect to database after 5 attempts. Server is up but DB may be unavailable.')
        console.log(`SIKHA Server running on http://localhost:${PORT}`)
      }
    }
  }
})

const gracefulShutdown = (signal: string) => {
  console.log(`Received ${signal}. Shutting down gracefully...`)
  server.close(() => {
    prisma.$disconnect()
    console.log('Server closed')
    process.exit(0)
  })
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'))
process.on('SIGINT', () => gracefulShutdown('SIGINT'))

export default app