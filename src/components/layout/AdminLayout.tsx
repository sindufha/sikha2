import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import {
  LayoutDashboard, Users, GraduationCap, Shield, QrCode, Camera,
  FileText, Clock, Activity, LogOut, Menu, School, ChevronDown, UserCircle, User
} from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import { cn } from '@/lib/utils'
import Button from '@/components/ui/Button'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/DropdownMenu'

const navItems = [
  { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/siswa', icon: Users, label: 'Data Siswa' },
  { to: '/admin/kelas', icon: GraduationCap, label: 'Data Kelas' },
  { to: '/admin/users', icon: Shield, label: 'Data Pengguna' },
  { to: '/admin/generate-qr', icon: QrCode, label: 'Generate QR' },
  { to: '/admin/presensi-qr', icon: Camera, label: 'Scan QR' },
  { to: '/admin/laporan', icon: FileText, label: 'Laporan Presensi' },
  { to: '/admin/pengaturan-jam', icon: Clock, label: 'Pengaturan Jam' },
  { to: '/admin/audit-log', icon: Activity, label: 'Log Aktivitas' },
  { to: '/admin/profil', icon: UserCircle, label: 'Profil' },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(true)
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current)
      }
    }
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const handleProfil = () => navigate('/admin/profil')

  const pageTitle = navItems.find(item => location.pathname === item.to)?.label || 'Dashboard'

  return (
    <div className="h-screen bg-background flex overflow-hidden">
      {/* ── Sidebar ── */}
      <aside
        onMouseEnter={() => {
          if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current)
          }
          setCollapsed(false)
        }}
        onMouseLeave={() => {
          hoverTimeoutRef.current = setTimeout(() => {
            setCollapsed(true)
          }, 300)
        }}
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex flex-col bg-sidebar border-r border-white/5 rounded-r-2xl transition-all duration-300 ease-in-out',
          'transform lg:translate-x-0 lg:relative lg:flex lg:shrink-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
          collapsed ? 'w-60 lg:w-16' : 'w-60'
        )}
      >

        {/* Logo */}
        <div className={cn("h-14 flex items-center shrink-0 border-b border-white/10", collapsed ? "lg:justify-center lg:px-0" : "gap-2.5 px-4")}>
          <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center shrink-0 shadow-sm shadow-primary/10">
            <School className="w-4 h-4 text-primary" />
          </div>
          <div className={cn("min-w-0 transition-opacity duration-300", collapsed ? "lg:opacity-0 lg:w-0 lg:overflow-hidden" : "opacity-100")}>
            <h2 className="font-heading text-sm font-bold text-white leading-tight">SIKHA</h2>
            <p className="text-[10px] text-sidebar-text leading-tight">SDI Khadijah Sukorejo</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto p-2.5 space-y-0.5 mt-1 custom-scrollbar">
          {navItems.map(item => {
            const isActive = location.pathname === item.to
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                  isActive
                    ? 'bg-sidebar-active text-white font-semibold shadow-md shadow-black/10'
                    : 'text-sidebar-text hover:bg-sidebar-hover hover:text-white',
                  collapsed ? 'lg:justify-center lg:px-0 lg:w-10 lg:h-10 lg:mx-auto' : ''
                )}
                onClick={() => setSidebarOpen(false)}
                title={collapsed ? item.label : undefined}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span className={cn("truncate transition-opacity duration-300", collapsed ? "lg:opacity-0 lg:w-0 lg:overflow-hidden" : "opacity-100")}>
                  {item.label}
                </span>
              </NavLink>
            )
          })}
        </nav>

        {/* User footer */}
        <div className="p-2.5 border-t border-white/10 shrink-0">
          <div className={cn("flex items-center rounded-lg", collapsed ? "lg:justify-center lg:py-1" : "gap-2.5 px-3.5 py-2")}>
            <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0">
              <span className="text-xs font-bold text-primary">{user?.nama?.charAt(0) || 'A'}</span>
            </div>
            <div className={cn("min-w-0 flex-1 transition-opacity duration-300", collapsed ? "lg:opacity-0 lg:w-0 lg:overflow-hidden" : "opacity-100")}>
              <p className="text-xs font-semibold text-white truncate">{user?.nama || 'Admin'}</p>
              <p className="text-[10px] text-sidebar-text">Administrator</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col min-h-0 min-w-0 overflow-hidden">
        {/* Header */}
        <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-border px-4 lg:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Button className="lg:hidden shrink-0" variant="ghost" size="icon" onClick={() => setSidebarOpen(true)} aria-label="Buka menu">
              <Menu className="w-4 h-4" />
            </Button>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-text truncate">{pageTitle}</h1>
            </div>
          </div>

          {/* User menu */}
          <DropdownMenu>
            <DropdownMenuTrigger className="rounded-lg pl-2 pr-2.5 py-1.5 flex items-center gap-2 hover:bg-slate-100 text-text-secondary">
              <div className="w-6 h-6 rounded-md bg-primary flex items-center justify-center">
                <span className="text-[10px] font-bold text-white">{user?.nama?.charAt(0) || 'A'}</span>
              </div>
              <span className="hidden sm:block text-xs font-medium text-text-secondary max-w-[100px] truncate">{user?.nama}</span>
              <ChevronDown className="w-3.5 h-3.5 text-text-muted" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>{user?.nama}</DropdownMenuLabel>
              <p className="px-3 pb-1.5 text-[11px] text-text-muted">Administrator</p>
              <DropdownMenuSeparator />
              <DropdownMenuItem icon={<User />} onClick={handleProfil}>
                Profil Saya
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem icon={<LogOut />} variant="danger" onClick={handleLogout}>
                Keluar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
