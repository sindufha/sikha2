/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { api } from '@/lib/api'
import { getHariIni } from '@/lib/utils'
import StatCard from '@/components/ui/StatCard'
import Skeleton, { CardSkeleton } from '@/components/ui/Skeleton'
import EmptyState from '@/components/ui/EmptyState'
import {
  Users, Shield, CheckCircle2,
  XCircle, School, AlertTriangle
} from 'lucide-react'

function AttendanceLineChart() {
  const points = [
    { label: 'Pekan 1', value: 94 },
    { label: 'Pekan 2', value: 96 },
    { label: 'Pekan 3', value: 92 },
    { label: 'Pekan 4', value: 95 },
    { label: 'Pekan 5', value: 97 },
    { label: 'Pekan 6', value: 98 },
  ]

  const width = 500
  const height = 150
  const padding = 20

  const chartWidth = width - padding * 2
  const chartHeight = height - padding * 2

  const pointsCoordinates = points.map((p, index) => {
    const x = padding + (index / (points.length - 1)) * chartWidth
    const y = padding + chartHeight - ((p.value - 90) / 10) * chartHeight
    return `${x},${y}`
  })

  const pathD = `M ${pointsCoordinates.join(' L ')}`

  return (
    <div className="card p-4 flex flex-col justify-between bg-white border border-border/80 h-[260px] shadow-sm">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h3 className="text-xs font-bold text-text">Tren Kehadiran Mingguan</h3>
          <p className="text-[10px] text-text-muted">Persentase kehadiran 6 pekan terakhir</p>
        </div>
        <div className="flex items-center gap-2 text-[9px] font-semibold text-text-muted">
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            <span>Pekan Ini</span>
          </div>
        </div>
      </div>
      <div className="relative w-full h-[180px] mt-2 flex-1">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full">
          {[90, 95, 100].map((val) => {
            const y = padding + chartHeight - ((val - 90) / 10) * chartHeight
            return (
              <g key={val}>
                <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="#E7E7EE" strokeWidth="1" strokeDasharray="3 3" />
                <text x={padding - 5} y={y + 3} textAnchor="end" className="text-[9px] fill-text-muted font-medium">{val}%</text>
              </g>
            )
          })}
          <path d={pathD} fill="none" stroke="#007AFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {points.map((p, index) => {
            const [x, y] = pointsCoordinates[index].split(',').map(Number)
            return (
              <g key={index}>
                <circle cx={x} cy={y} r="4" fill="#007AFF" stroke="#FFFFFF" strokeWidth="1.5" />
              </g>
            )
          })}
          {points.map((p, index) => {
            const x = padding + (index / (points.length - 1)) * chartWidth
            return (
              <text key={index} x={x} y={height - 2} textAnchor="middle" className="text-[9px] fill-text-muted font-medium">{p.label}</text>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

function AttendanceCategoryChart() {
  const categories = [
    { label: 'Metode: Scan Kartu QR', value: 68, color: 'bg-primary' },
    { label: 'Metode: Presensi Manual', value: 32, color: 'bg-secondary' },
    { label: 'Gender: Laki-laki', value: 52, color: 'bg-success' },
    { label: 'Gender: Perempuan', value: 48, color: 'bg-primary-light' },
  ]

  return (
    <div className="card p-4 flex flex-col justify-between bg-white border border-border/80 h-[260px] shadow-sm">
      <div className="flex-1 flex flex-col justify-center">
        <h3 className="text-xs font-bold text-text mb-3">Metode & Distribusi</h3>
        <div className="space-y-3">
          {categories.map((c, i) => (
            <div key={i} className="space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-semibold text-text-muted">{c.label}</span>
                <span className="font-bold text-text tabular-nums">{c.value}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden w-full">
                <div className={`h-full rounded-full ${c.color}`} style={{ width: `${c.value}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return

    const fetchDashboard = user.role === 'ADMIN'
      ? api.admin.dashboard()
      : api.guru.dashboard()

    fetchDashboard
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [user])

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse p-4">
        <Skeleton className="h-5 w-36 mb-2" />
        <CardSkeleton count={4} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-[260px] w-full rounded-2xl" />
          <Skeleton className="h-[260px] w-full rounded-2xl" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <EmptyState
          icon={<XCircle className="w-7 h-7" />}
          title="Gagal memuat data"
          description={error}
        />
      </div>
    )
  }

  const stats = data?.stats || {}
  const totalSiswa = stats.totalSiswa || 0
  const totalKelas = user?.role === 'ADMIN' ? (stats.totalKelas || 0) : (data?.kelas?.length || 0)
  const hadir = stats.hadir || 0

  const fourthStatLabel = user?.role === 'ADMIN' ? 'Total Guru' : 'Belum Presensi'
  const fourthStatVal = user?.role === 'ADMIN' ? (stats.totalGuru || 0) : (stats.belumPresensi || 0)
  const fourthStatIcon = user?.role === 'ADMIN' ? <Shield className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />
  const fourthStatColor = user?.role === 'ADMIN' ? 'info' : 'warning'

  return (
    <div className="flex flex-col gap-3 p-1 sm:p-2 max-w-5xl mx-auto w-full h-full overflow-hidden">
      {/* Header */}
      <div className="flex justify-between items-center shrink-0 animate-in">
        <div>
          <h2 className="text-base font-bold text-text">Dashboard</h2>
          <p className="text-[10px] text-text-muted">{getHariIni()}</p>
        </div>
      </div>

      {/* Row 1: Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 shrink-0 animate-in animate-in-delay-1">
        <StatCard
          label="Total Siswa"
          value={totalSiswa}
          icon={<Users className="w-4 h-4" />}
          color="primary"
          className="p-2.5 shadow-none border border-border/60 hover:border-primary/20 transition-colors"
        />
        <StatCard
          label="Total Kelas"
          value={totalKelas}
          icon={<School className="w-4 h-4" />}
          color="success"
          className="p-2.5 shadow-none border border-border/60 hover:border-success/20 transition-colors"
        />
        <StatCard
          label="Hadir Hari Ini"
          value={hadir}
          icon={<CheckCircle2 className="w-4 h-4" />}
          color="success"
          className="p-2.5 shadow-none border border-border/60 hover:border-success/20 transition-colors"
        />
        <StatCard
          label={fourthStatLabel}
          value={fourthStatVal}
          icon={fourthStatIcon}
          color={fourthStatColor as any}
          className="p-2.5 shadow-none border border-border/60 hover:border-warning/20 transition-colors"
        />
      </div>

      {/* Row 2: Main Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 shrink-0 animate-in animate-in-delay-2">
        <AttendanceLineChart />
        <AttendanceCategoryChart />
      </div>
    </div>
  )
}
