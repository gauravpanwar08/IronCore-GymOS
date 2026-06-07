import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Search, ChevronDown, User, Settings, LogOut } from 'lucide-react'
import useAuthStore from '@/context/authStore'
import { getInitials } from '@/utils/helpers'

export default function Topbar({ title }) {
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const displayName = user?.name || user?.first_name || 'Admin'
  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : getInitials(user?.first_name, user?.last_name)

  return (
    <header className="h-14 bg-surface-800 border-b border-surface-600 flex items-center justify-between px-5 shrink-0">
      {/* Left: breadcrumb title */}
      <h2 className="font-display font-semibold text-sm text-ink-200 hidden sm:block">
        {title}
      </h2>

      {/* Right: actions */}
      <div className="flex items-center gap-3 ml-auto">
        {/* Profile dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen((v) => !v)}
            className="flex items-center gap-2 hover:bg-surface-700 rounded-lg px-2 py-1.5 transition-colors"
          >
            <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
              <span className="text-xs font-mono font-semibold text-amber-400">{initials}</span>
            </div>
            <span className="text-sm text-ink-200 hidden sm:block">{displayName}</span>
            <ChevronDown className={`w-3 h-3 text-ink-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-44 card shadow-card-hover z-30 py-1 animate-fade-in">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-rose-400 hover:bg-rose-500/10 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
