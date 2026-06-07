import { Navigate, Outlet, useLocation } from 'react-router-dom'
import useAuthStore from '@/context/authStore'

/**
 * ProtectedRoute
 *
 * requiredRole = 'admin'  → only admins pass; members sent to /member/login
 * requiredRole = 'user'   → only members pass; admins sent to /admin/dashboard
 * requiredRole = undefined → any authenticated user passes
 */
export default function ProtectedRoute({ requiredRole }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const role = useAuthStore((s) => s.role)
  const location = useLocation()

  if (!isAuthenticated) {
    const loginPath = requiredRole === 'user' ? '/member/login' : '/login'
    return <Navigate to={loginPath} state={{ from: location }} replace />
  }

  if (requiredRole && role !== requiredRole) {
    // Authenticated but wrong role — redirect to their own dashboard
    const redirect = role === 'admin' ? '/admin/dashboard' : '/member/dashboard'
    return <Navigate to={redirect} replace />
  }

  return <Outlet />
}
