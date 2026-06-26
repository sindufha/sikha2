import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '@/lib/api'
import { getHariIni } from '@/lib/utils'
import StatCard from '@/components/ui/StatCard'
import PresensiDonut from '@/components/ui/PresensiDonut'
import Badge from '@/components/ui/Badge'
import EmptyState from '@/components/ui/EmptyState'
import { CardSkeleton, TableSkeleton } from '@/components/ui/Skeleton'
import { STATUS_LABELS, type StatusPresensi } from '@/types'
import {
  Users, CheckCircle2, XCircle, Clock, AlertTriangle,
  ClipboardCheck, FileText, School, Bell,
} from 'lucide-react'

const STATUS_BADGE: Record<string, 'success' | 'info' | 'warning' | 'error'> = {
  HADIR: 'success',
  IZIN: 'info',
  SAKIT: 'warning',
  ALFA: 'error',
  TERLAMBAT: 'warning',
}

const DONUT_COLORS = {
  HADIR: '#34C759',
  TERLAMBAT: '#FF9500',
  IZIN: '#5856D6',
  SAKIT: '#FFCC00',
  ALFA: '#FF3B30',
}

export default function GuruDashboard() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    api.guru.dashboard()
      .then(setData)
      .catch(err => {
        setData(null)
        setError(err.message)
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="space-y-6"><CardSkeleton count={4} /><TableSkeleton rows={5} cols={4} /></div>

  if (error) {
    return (
      <EmptyState
        icon={<XCircle className="w-7 h-7" />}
        title="Gagal memuat data"
        description={error}
      />
    )
  }

  const { stats, siswa, kelas } = data || {}
  const totalPresensi = (stats?.hadir || 0) + (stats?.izin || 0) + (stats?.sakit || 0) + (stats?.alfa || 0)

  const presensiSegments = [
    { label: 'Hadir', value: stats?.hadir || 0, color: DONUT_COLORS.HADIR },
    { label: 'Terlambat', value: stats?.terlambat || 0, color: DONUT_COLORS.TERLAMBAT },
    { label: 'Izin', value: stats?.izin || 0, color: DONUT_COLORS.IZIN },
    { label: 'Sakit', value: stats?.sakit || 0, color: DONUT_COLORS.SAKIT },
    { label: 'Alfa', value: stats?.alfa || 0, color: DONUT_COLORS.ALFA },
  ].filter(s => s.value > 0)

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="animate-in">
        <p className="page-title">{getHariIni()}</p>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="animate-in animate-in-delay-1">
          <div className="card flex items-center gap-4 hover:shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Total Siswa</p>
              <p className="text-2xl font-bold text-text mt-0.5 tabular-nums tracking-tight">{stats?.totalSiswa || (siswa?.length || 0)}</p>
            </div>
          </div>
        </div>
        <div className="animate-in animate-in-delay-1">
          <div className="card flex items-center gap-4 hover:shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-success-bg flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5 text-success" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Hadir</p>
              <p className="text-2xl font-bold text-text mt-0.5 tabular-nums tracking-tight">{stats?.hadir || 0}</p>
            </div>
          </div>
        </div>
        <div className="animate-in animate-in-delay-1">
          <div className="card flex items-center gap-4 hover:shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-warning-bg flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5 text-warning" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Belum Presensi</p>
              <p className="text-2xl font-bold text-text mt-0.5 tabular-nums tracking-tight">{stats?.belumPresensi || 0}</p>
            </div>
          </div>
        </div>
        <div className="animate-in animate-in-delay-1">
          <div className="card flex items-center gap-4 hover:shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
              <School className="w-5 h-5 text-purple-600" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Total Kelas</p>
              <p className="text-2xl font-bold text-text mt-0.5 tabular-nums tracking-tight">{kelas?.length || 0}</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Grafik & Info Kelas ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Donut Chart */}
        <div className="lg:col-span-2 card animate-in animate-in-delay-2">
          <h2 className="text-sm font-bold mb-4">Presensi Hari Ini</h2>
          {totalPresensi === 0 ? (
            <div className="py-8 text-center">
              <Clock className="w-8 h-8 text-text-muted/40 mx-auto mb-2" />
              <p className="text-sm text-text-muted">Belum ada data presensi</p>
            </div>
          ) : (
            <PresensiDonut segments={presensiSegments} total={totalPresensi} />
          )}
        </div>

        {/* Kelas Info + Stats */}
        <div className="lg:col-span-3 card animate-in animate-in-delay-2">
          <h2 className="text-sm font-bold mb-4">Kelas</h2>
          {kelas?.map((k: any) => (
            <div key={k.id} className="flex items-center gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-border/80 mb-3 last:mb-0 hover:border-primary/20 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
                <School className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-text">Kelas {k.nama}</p>
                <p className="text-xs text-text-secondary mt-0.5">{k._count.siswa} siswa</p>
              </div>
            </div>
          ))}

          {/* Stat detail breakdown */}
          {stats && (
            <div className="grid grid-cols-5 gap-2 mt-4">
              {[
                { label: 'Hadir', value: stats.hadir, color: 'text-success', bg: 'bg-success-bg' },
                { label: 'Telat', value: stats.terlambat, color: 'text-warning', bg: 'bg-warning-bg' },
                { label: 'Izin', value: 'stats.izin', color: 'text-secondary', bg: 'bg-secondary-light/35', overrideVal: stats.izin },
                { label: 'Sakit', value: 'stats.sakit', color: 'text-warning', bg: 'bg-warning-bg', overrideVal: stats.sakit },
                { label: 'Alfa', value: stats.alfa, color: 'text-error', bg: 'bg-error-bg' },
              ].map(s => (
                <div key={s.label} className={`text-center p-2.5 rounded-lg ${s.bg} border border-border/20`}>
                  <span className={`text-sm font-bold tabular-nums ${s.color}`}>{typeof s.overrideVal !== 'undefined' ? s.overrideVal : s.value}</span>
                  <p className="text-[10px] text-text-secondary font-medium mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Alert ── */}
      {stats?.belumPresensi > 0 && (
        <div className="flex items-start gap-3.5 p-4 rounded-xl bg-warning-bg border border-warning/15 animate-in animate-in-delay-2">
          <div className="w-8 h-8 rounded-lg bg-white/60 flex items-center justify-center shrink-0 border border-warning/10">
            <Bell className="w-4.5 h-4.5 text-warning" />
          </div>
          <div className="flex-1 min-w-0 pt-0.5">
            <p className="text-sm font-semibold text-warning-text">
              {stats.belumPresensi} siswa belum melakukan presensi
            </p>
            <p className="text-xs text-warning-text/80 mt-0.5">Gunakan presensi manual atau QR untuk mencatat kehadiran</p>
          </div>
        </div>
      )}

      {/* ── Student List ── */}
      <div className="card animate-in animate-in-delay-3">
        <h2 className="text-base font-bold mb-4">Siswa Hari Ini</h2>
        {(!siswa || siswa.length === 0) ? (
          <EmptyState icon={<Users className="w-6 h-6" />} title="Belum ada data siswa" description="Tidak ada siswa untuk ditampilkan" />
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>NIS</th>
                  <th>Nama</th>
                  <th>Kelas</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {siswa.map((s: any) => (
                  <tr key={s.id}>
                    <td className="font-mono text-xs font-medium">{s.nis}</td>
                    <td className="font-semibold">{s.nama}</td>
                    <td className="text-text-secondary">{s.kelas?.nama}</td>
                    <td>
                      {s.presensi?.[0] ? (
                        <Badge variant={STATUS_BADGE[s.presensi[0].status] || 'default'}>
                          {STATUS_LABELS[s.presensi[0].status as StatusPresensi]}
                        </Badge>
                      ) : (
                        <Badge variant="default">Belum</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Quick Actions ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in animate-in-delay-3">
        <button onClick={() => navigate('/guru/presensi-manual')} className="card-button p-4 flex items-center gap-4 hover:border-primary/30 hover:shadow-md transition-all duration-200 bg-white">
          <div className="w-10 h-10 rounded-xl bg-success-bg flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-5 h-5 text-success" />
          </div>
          <div className="text-left min-w-0">
            <h3 className="font-semibold text-sm text-text">Presensi Manual</h3>
            <p className="text-xs text-text-secondary mt-0.5">Isi presensi siswa secara manual</p>
          </div>
        </button>
        <button onClick={() => navigate('/guru/laporan')} className="card-button p-4 flex items-center gap-4 hover:border-primary/30 hover:shadow-md transition-all duration-200 bg-white">
          <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5 text-primary" />
          </div>
          <div className="text-left min-w-0">
            <h3 className="font-semibold text-sm text-text">Laporan Presensi</h3>
            <p className="text-xs text-text-secondary mt-0.5">Lihat dan cetak laporan kehadiran</p>
          </div>
        </button>
      </div>
    </div>
  )
}
