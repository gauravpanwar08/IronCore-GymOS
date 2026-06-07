import { NavLink, useNavigate } from 'react-router-dom'
import { cn } from '@/utils/helpers'
import useAuthStore from '@/context/authStore'
import {
  LayoutDashboard, Users, Package, BookOpen,
  CreditCard, BarChart2, Tag, LogOut, ChevronRight,
  Dumbbell
} from 'lucide-react'

const navItems = [
  { to: '/admin/dashboard',  label: 'Dashboard',  icon: LayoutDashboard },
  { to: '/admin/members',    label: 'Members',     icon: Users },
  { to: '/admin/categories', label: 'Categories',  icon: Tag },
  { to: '/admin/packages',   label: 'Plans',       icon: Package },
  { to: '/admin/bookings',   label: 'Bookings',    icon: BookOpen },
  { to: '/admin/payments',   label: 'Payments',    icon: CreditCard },
  { to: '/admin/reports',    label: 'Reports',     icon: BarChart2 },
]

export default function Sidebar({ collapsed, onToggle }) {
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside className={cn(
      'h-screen flex flex-col bg-surface-800 border-r border-surface-600 transition-all duration-300',
      collapsed ? 'w-16' : 'w-56'
    )}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-surface-600 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center shrink-0">
          <Dumbbell className="w-4 h-4 text-surface-900" />
        </div>
        {!collapsed && (
          <span className="font-display font-bold text-ink-100 text-sm tracking-wide truncate">
            IronCore
          </span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150 group relative',
              isActive
                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                : 'text-ink-400 hover:bg-surface-700 hover:text-ink-200'
            )}
            title={collapsed ? label : undefined}
          >
            {({ isActive }) => (
              <>
                <Icon className={cn('w-4 h-4 shrink-0', isActive && 'text-amber-400')} />
                {!collapsed && (
                  <span className="flex-1 truncate font-medium">{label}</span>
                )}
                {!collapsed && isActive && (
                  <ChevronRight className="w-3 h-3 text-amber-500/60" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-2 py-4 border-t border-surface-600 space-y-1 shrink-0">
        <button
          onClick={onToggle}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-ink-400 hover:bg-surface-700 hover:text-ink-200 transition-colors"
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          <ChevronRight className={cn('w-4 h-4 shrink-0 transition-transform', !collapsed && 'rotate-180')} />
          {!collapsed && <span className="font-medium">Collapse</span>}
        </button>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-ink-400 hover:bg-rose-500/10 hover:text-rose-400 transition-colors"
          title={collapsed ? 'Logout' : undefined}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="font-medium">Logout</span>}
        </button>
      </div>
    </aside>
  )
}
