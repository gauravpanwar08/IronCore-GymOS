import { useState, useEffect } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import useAuthStore from '@/context/authStore'
import { memberAPI } from '@/api/endpoints'
import { cn, getInitials } from '@/utils/helpers'
import {
  LayoutDashboard, Package, BookOpen, User,
  LogOut, Dumbbell, ChevronRight, Menu, X
} from 'lucide-react'

const navItems = [
  { to: '/member/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/member/packages',  label: 'Browse Plans', icon: Package },
  { to: '/member/bookings',  label: 'My Bookings', icon: BookOpen },
  { to: '/member/profile',   label: 'My Profile', icon: User },
]

const pageTitles = {
  '/member/dashboard': 'Dashboard',
  '/member/packages':  'Browse Plans',
  '/member/bookings':  'My Bookings',
  '/member/profile':   'My Profile',
}

export default function MemberLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const location = useLocation()

  const title = pageTitles[location.pathname] || 'Member Portal'

  useEffect(() => {
    memberAPI.getProfile()
      .then(({ data }) => setUser(data.data))
      .catch(() => {})
  }, [setUser])

  const handleLogout = () => { logout(); navigate('/member/login') }

  const displayName = user?.first_name
    ? `${user.first_name} ${user.last_name || ''}`.trim()
    : user?.name || 'Member'
  const initials = user?.first_name
    ? getInitials(user.first_name, user.last_name)
    : 'ME'

  const SidebarContent = ({ mobile = false }) => (
    <>
      {/* Logo */}
      <div className={cn(
        'flex items-center gap-3 px-4 py-5 border-b border-surface-600 shrink-0',
        mobile && 'justify-between'
      )}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center shrink-0">
            <Dumbbell className="w-4 h-4 text-surface-900" />
          </div>
          {(!collapsed || mobile) && (
            <span className="font-display font-bold text-ink-100 text-sm tracking-wide truncate">
              IronCore
            </span>
          )}
        </div>
        {mobile && (
          <button onClick={() => setMobileOpen(false)} className="text-ink-400 hover:text-ink-200">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Member badge */}
      {(!collapsed || mobile) && (
        <div className="px-3 py-3 border-b border-surface-600 shrink-0">
          <div className="flex items-center gap-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/20 flex items-center justify-center shrink-0">
              <span className="text-xs font-mono font-semibold text-emerald-400">{initials}</span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-ink-100 truncate">{displayName}</p>
              <p className="text-xs text-emerald-400/70">Member</p>
            </div>
          </div>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 px-2 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) => cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150',
              isActive
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                : 'text-ink-400 hover:bg-surface-700 hover:text-ink-200'
            )}
            title={collapsed && !mobile ? label : undefined}
          >
            {({ isActive }) => (
              <>
                <Icon className={cn('w-4 h-4 shrink-0', isActive && 'text-emerald-400')} />
                {(!collapsed || mobile) && <span className="flex-1 truncate font-medium">{label}</span>}
                {(!collapsed || mobile) && isActive && <ChevronRight className="w-3 h-3 text-emerald-500/60" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-2 py-4 border-t border-surface-600 space-y-1 shrink-0">
        {!mobile && (
          <button onClick={() => setCollapsed(c => !c)}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-ink-400 hover:bg-surface-700 hover:text-ink-200 transition-colors"
            title={collapsed ? 'Expand' : 'Collapse'}>
            <ChevronRight className={cn('w-4 h-4 shrink-0 transition-transform', !collapsed && 'rotate-180')} />
            {!collapsed && <span className="font-medium">Collapse</span>}
          </button>
        )}
        <button onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-ink-400 hover:bg-rose-500/10 hover:text-rose-400 transition-colors">
          <LogOut className="w-4 h-4 shrink-0" />
          {(!collapsed || mobile) && <span className="font-medium">Sign out</span>}
        </button>
      </div>
    </>
  )

  return (
    <div className="flex h-screen bg-surface-900 overflow-hidden">
      {/* Desktop sidebar */}
      <aside className={cn(
        'h-screen flex-col bg-surface-800 border-r border-surface-600 transition-all duration-300 hidden md:flex',
        collapsed ? 'w-16' : 'w-56'
      )}>
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-surface-900/80 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-56 flex flex-col bg-surface-800 border-r border-surface-600 animate-slide-in">
            <SidebarContent mobile />
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-14 bg-surface-800 border-b border-surface-600 flex items-center justify-between px-5 shrink-0">
          <div className="flex items-center gap-3">
            {/* Mobile menu toggle */}
            <button onClick={() => setMobileOpen(true)}
              className="md:hidden p-1.5 rounded-md hover:bg-surface-600 text-ink-400 hover:text-ink-200 transition-colors">
              <Menu className="w-4 h-4" />
            </button>
            <h2 className="font-display font-semibold text-sm text-ink-200 hidden sm:block">{title}</h2>
          </div>
          {/* Member badge in topbar for mobile */}
          <div className="flex items-center gap-2 md:hidden">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
              <span className="text-xs font-mono font-semibold text-emerald-400">{initials}</span>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2">
            <span className="text-xs text-ink-400">Welcome,</span>
            <span className="text-xs font-medium text-ink-200">{displayName}</span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-5 lg:p-6 animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
