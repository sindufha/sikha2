import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '@/lib/api'
import { getHariIni } from '@/lib/utils'
import StatCard from '@/components/ui/StatCard'
import PresensiDonut from '@/components/ui/PresensiDonut'
import { CardSkeleton, TableSkeleton } from '@/components/ui/Skeleton'
import EmptyState from '@/components/ui/EmptyState'
import {
  Users, GraduationCap, Shield, CheckCircle2,
  XCircle, Clock, AlertTriangle, UserCheck, QrCode,
} from 'lucide-react'

const DONUT_COLORS = {
  HADIR: '#34C759',
  TERLAMBAT: '#FF9500',
  IZIN: '#5856D6',
  SAKIT: '#FFCC00',
  ALFA: '#FF3B30',
}

function AttendanceLineChart() {
  const points = [
    { label: 'Pekan 1', value: 94 },
    { label: 'Pekan 2', value: 96 },
    { label: 'Pekan 3', value: 92 },
    { label: 'Pekan 4', value: 95 },
    { label: 'Pekan 5', value: 97 },
    { label: 'Pekan 6', value: 98 },
  ];

  const width = 500;
  const height = 180;
  const padding = 30;

  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  const pointsCoordinates = points.map((p, index) => {
    const x = padding + (index / (points.length - 1)) * chartWidth;
    const y = padding + chartHeight - ((p.value - 90) / 10) * chartHeight;
    return `${x},${y}`;
  });

  const pathD = `M ${pointsCoordinates.join(' L ')}`;

  return (
    <div className="card h-full flex flex-col justify-between bg-white">
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-text">Tren Kehadiran Mingguan</h3>
            <p className="text-xs text-text-secondary mt-0.5">Rata-rata kehadiran siswa (%) dalam 6 pekan terakhir</p>
          </div>
          <div className="flex items-center gap-3 text-[10px] font-semibold text-text-secondary shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-primary" />
              <span>Pekan Ini</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-200" />
              <span>Rata-rata Lalu</span>
            </div>
          </div>
        </div>
      </div>
      <div className="relative w-full h-[180px] mt-2">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full">
          {[90, 95, 100].map((val) => {
            const y = padding + chartHeight - ((val - 90) / 10) * chartHeight;
            return (
              <g key={val}>
                <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="#E7E7EE" strokeWidth="1" strokeDasharray="4 4" />
                <text x={padding - 8} y={y + 4} textAnchor="end" className="text-[10px] fill-text-muted font-medium">{val}%</text>
              </g>
            );
          })}
          <path d={pathD} fill="none" stroke="#007AFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {points.map((p, index) => {
            const [x, y] = pointsCoordinates[index].split(',').map(Number);
            return (
              <g key={index} className="group cursor-pointer">
                <circle cx={x} cy={y} r="5" fill="#007AFF" stroke="#FFFFFF" strokeWidth="2" />
                <circle cx={x} cy={y} r="8" fill="#007AFF" className="opacity-0 group-hover:opacity-20 transition-opacity" />
              </g>
            );
          })}
          {points.map((p, index) => {
            const x = padding + (index / (points.length - 1)) * chartWidth;
            return (
              <text key={index} x={x} y={height - 5} textAnchor="middle" className="text-[10px] fill-text-secondary font-medium">{p.label}</text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function AttendanceCategoryChart() {
  const categories = [
    { label: 'Metode: Scan Kartu QR', value: 68, color: 'bg-primary' },
    { label: 'Metode: Presensi Manual', value: 32, color: 'bg-secondary' },
    { label: 'Gender: Siswa Laki-laki', value: 52, color: 'bg-success' },
    { label: 'Gender: Siswa Perempuan', value: 48, color: 'bg-primary-light' },
  ];

  return (
    <div className="card h-full flex flex-col justify-between bg-white">
      <div>
        <h3 className="text-sm font-bold text-text mb-4">Metode & Distribusi</h3>
        <div className="space-y-4">
          {categories.map((c, i) => (
            <div key={i} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-text-secondary">{c.label}</span>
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
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    api.admin.dashboard()
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="space-y-6"><CardSkeleton count={4} /><CardSkeleton count={3} /><TableSkeleton rows={4} cols={3} /></div>

  if (error) {
    return (
      <EmptyState
        icon={<XCircle className="w-7 h-7" />}
        title="Gagal memuat data"
        description={error}
      />
    )
  }

  const { stats, daftarKelas } = data
  const presensiSegments = [
    { label: 'Hadir', value: stats.hadir, color: DONUT_COLORS.HADIR },
    { label: 'Terlambat', value: stats.terlambat, color: DONUT_COLORS.TERLAMBAT },
    { label: 'Izin', value: stats.izin, color: DONUT_COLORS.IZIN },
    { label: 'Sakit', value: stats.sakit, color: DONUT_COLORS.SAKIT },
    { label: 'Alfa', value: stats.alfa, color: DONUT_COLORS.ALFA },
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
              <p className="text-2xl font-bold text-text mt-0.5 tabular-nums tracking-tight">{stats.totalSiswa}</p>
            </div>
          </div>
        </div>
        <div className="animate-in animate-in-delay-1">
          <div className="card flex items-center gap-4 hover:shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5 text-purple-600" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Total Kelas</p>
              <p className="text-2xl font-bold text-text mt-0.5 tabular-nums tracking-tight">{stats.totalKelas}</p>
            </div>
          </div>
        </div>
        <div className="animate-in animate-in-delay-1">
          <div className="card flex items-center gap-4 hover:shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-indigo-600" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Total Guru</p>
              <p className="text-2xl font-bold text-text mt-0.5 tabular-nums tracking-tight">{stats.totalGuru}</p>
            </div>
          </div>
        </div>
        <div className="animate-in animate-in-delay-1">
          <div className="card flex items-center gap-4 hover:shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-success-bg flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5 text-success" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Presensi Hari Ini</p>
              <p className="text-2xl font-bold text-text mt-0.5 tabular-nums tracking-tight">{stats.totalPresensiHariIni}</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Tren & Kategori (Figma Dashboard Overview) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 animate-in animate-in-delay-2">
        <div className="lg:col-span-2">
          <AttendanceLineChart />
        </div>
        <div className="lg:col-span-1">
          <AttendanceCategoryChart />
        </div>
      </div>

      {/* ── Grafik Presensi ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Donut Chart */}
        <div className="lg:col-span-2 card animate-in animate-in-delay-2">
          <h2 className="text-sm font-bold mb-4">Presensi Hari Ini</h2>
          {stats.totalPresensiHariIni === 0 ? (
            <div className="py-8 text-center">
              <Clock className="w-8 h-8 text-text-muted/40 mx-auto mb-2" />
              <p className="text-sm text-text-muted">Belum ada data presensi</p>
            </div>
          ) : (
            <PresensiDonut segments={presensiSegments} total={stats.totalPresensiHariIni} />
          )}
        </div>

        {/* Per-Class Stats */}
        <div className="lg:col-span-3 card animate-in animate-in-delay-2">
          <h2 className="text-sm font-bold mb-4">Kehadiran Per Kelas</h2>
          {daftarKelas.length === 0 ? (
            <EmptyState icon={<GraduationCap className="w-6 h-6" />} title="Belum ada kelas" description="Tambahkan kelas untuk memulai" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {daftarKelas.map((k: any, i: number) => {
                const colors = ['#3b82f6', '#0d9488', '#6d28d9', '#059669']
                const color = colors[i % colors.length]
                return (
                  <div
                    key={k.id}
                    className="p-3 rounded-xl border border-border hover:shadow-sm transition-shadow"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold">Kelas {k.nama}</span>
                      <span className="text-[11px] text-text-muted tabular-nums">{k._count.siswa} siswa</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${Math.min(100, (k._count.siswa / 15) * 100)}%`, background: `linear-gradient(90deg, ${color}, ${color}88)` }}
                      />
                    </div>
                    <p className="text-[11px] text-text-muted mt-1.5">
                      <span className="font-medium" style={{ color }}>{k.waliKelas?.nama || '—'}</span>
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Status Breakdown ── */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="animate-in animate-in-delay-2"><StatCard label="Hadir" value={stats.hadir} icon={<CheckCircle2 className="w-5 h-5" />} color="success" /></div>
        <div className="animate-in animate-in-delay-2"><StatCard label="Terlambat" value={stats.terlambat} icon={<Clock className="w-5 h-5" />} color="warning" /></div>
        <div className="animate-in animate-in-delay-2"><StatCard label="Izin" value={stats.izin} icon={<Clock className="w-5 h-5" />} color="info" /></div>
        <div className="animate-in animate-in-delay-2"><StatCard label="Sakit" value={stats.sakit} icon={<AlertTriangle className="w-5 h-5" />} color="warning" /></div>
        <div className="animate-in animate-in-delay-2"><StatCard label="Alfa" value={stats.alfa} icon={<XCircle className="w-5 h-5" />} color="error" /></div>
      </div>

      {/* ── Daftar Kelas ── */}
      <div className="card animate-in animate-in-delay-3">
        <h2 className="text-base font-bold mb-4">Daftar Kelas</h2>
        {daftarKelas.length === 0 ? (
          <EmptyState icon={<GraduationCap className="w-6 h-6" />} title="Belum ada kelas" description="Tambahkan kelas untuk memulai" />
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Kelas</th>
                  <th>Wali Kelas</th>
                  <th>Jumlah Siswa</th>
                </tr>
              </thead>
              <tbody>
                {daftarKelas.map((k: any) => (
                  <tr key={k.id}>
                    <td className="font-semibold">Kelas {k.nama}</td>
                    <td>{k.waliKelas?.nama || <span className="text-text-muted italic">Belum ada</span>}</td>
                    <td>{k._count.siswa} siswa</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Quick Actions ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in animate-in-delay-3">
        <button onClick={() => navigate('/admin/siswa')} className="card-button p-4 flex items-center gap-4 hover:border-primary/30 hover:shadow-md transition-all duration-200 bg-white">
          <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-primary" />
          </div>
          <div className="text-left min-w-0">
            <h3 className="font-semibold text-sm text-text">Kelola Siswa</h3>
            <p className="text-xs text-text-secondary mt-0.5">Tambah, ubah, dan hapus data siswa</p>
          </div>
        </button>
        <button onClick={() => navigate('/admin/generate-qr')} className="card-button p-4 flex items-center gap-4 hover:border-primary/30 hover:shadow-md transition-all duration-200 bg-white">
          <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5 text-purple-600" />
          </div>
          <div className="text-left min-w-0">
            <h3 className="font-semibold text-sm text-text">Generate QR Code</h3>
            <p className="text-xs text-text-secondary mt-0.5">Buat QR Code per kelas atau semua siswa</p>
          </div>
        </button>
      </div>
    </div>
  )
}
