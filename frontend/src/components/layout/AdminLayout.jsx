import { useState, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import useAuthStore from '@/context/authStore'
import { adminAPI } from '@/api/endpoints'

const pageTitles = {
  '/admin/dashboard':  'Dashboard',
  '/admin/members':    'Members',
  '/admin/categories': 'Categories',
  '/admin/packages':   'Plans & Packages',
  '/admin/bookings':   'Bookings',
  '/admin/payments':   'Payments',
  '/admin/reports':    'Reports',
}

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()
  const setUser = useAuthStore((s) => s.setUser)

  const title = pageTitles[location.pathname] || 'IronCore'

  useEffect(() => {
    adminAPI.getMe().then(({ data }) => setUser(data.data)).catch(() => {})
  }, [setUser])

  return (
    <div className="flex h-screen bg-surface-900 overflow-hidden">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Topbar title={title} />
        <main className="flex-1 overflow-y-auto p-5 lg:p-6 animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
