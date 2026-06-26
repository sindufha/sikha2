import { Router, Response } from 'express'
import QRCode from 'qrcode'
import crypto from 'crypto'
import { authenticate, authorize, AuthRequest } from '../middleware/auth'
import prisma from '../lib/prisma'

const router = Router()
router.use(authenticate)
router.use(authorize('ADMIN', 'GURU'))

const JWT_SECRET = process.env.JWT_SECRET || ''

/**
 * Signed QR payload — prevents forgery and replay attacks.
 *
 * Structure:
 *   { siswaId, nis, nama, kelas, timestamp, signature }
 *
 * - `signature` is HMAC-SHA256(siswaId + timestamp) using JWT_SECRET as key.
 * - On scan the server recomputes the HMAC and rejects mismatches.
 * - `timestamp` is validated to be within 5 minutes of server time.
 */
function signQRPayload(siswaId: string, nis: string, nama: string, kelas: string) {
  const timestamp = Date.now()
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${siswaId}:${timestamp}`)
    .digest('hex')
  return { siswaId, nis, nama, kelas, timestamp, signature }
}

function buildQRCode() {
  return async (siswa: { id: string; nis: string; nama: string; kelas: { nama: string } }) => {
    const payload = signQRPayload(siswa.id, siswa.nis, siswa.nama, siswa.kelas.nama)
    const qrData = JSON.stringify(payload)
    const qrImage = await QRCode.toDataURL(qrData, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 256,
      color: { dark: '#2D3436', light: '#FFF5F5' },
    })
    return { siswaId: siswa.id, nis: siswa.nis, nama: siswa.nama, kelas: siswa.kelas.nama, qrCode: qrImage }
  }
}

router.get('/kelas/:kelasId', async (req: AuthRequest, res: Response) => {
  try {
    const siswaList = await prisma.siswa.findMany({
      where: { kelasId: req.params.kelasId },
      include: { kelas: true },
      orderBy: { nama: 'asc' },
    })

    const qrCodes = await Promise.all(siswaList.map(buildQRCode()))

    const namaKelas = siswaList[0]?.kelas?.nama || ''
    res.json({ success: true, data: { kelas: namaKelas, siswa: qrCodes } })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Gagal generate QR Code' })
  }
})

router.get('/semua', async (req: AuthRequest, res: Response) => {
  try {
    const siswaList = await prisma.siswa.findMany({
      include: { kelas: true },
      orderBy: [{ kelasId: 'asc' }, { nama: 'asc' }],
    })

    const qrCodes = await Promise.all(siswaList.map(buildQRCode()))

    res.json({ success: true, data: { total: siswaList.length, siswa: qrCodes } })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Gagal generate QR Code' })
  }
})

export default router