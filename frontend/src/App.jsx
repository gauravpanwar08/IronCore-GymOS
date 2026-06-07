import { Routes, Route, Navigate } from 'react-router-dom'
import { Suspense, lazy } from 'react'

import ProtectedRoute from '@/routes/ProtectedRoute'
import AdminLayout    from '@/components/layout/AdminLayout'
import MemberLayout   from '@/components/layout/MemberLayout'

// ── Auth pages (eager — needed immediately) ───────────────────────────────────
import LoginPage          from '@/pages/auth/LoginPage'
import MemberLoginPage    from '@/pages/auth/MemberLoginPage'
import MemberRegisterPage from '@/pages/auth/MemberRegisterPage'

// ── Admin pages (lazy) ────────────────────────────────────────────────────────
const DashboardPage  = lazy(() => import('@/pages/admin/DashboardPage'))
const MembersPage    = lazy(() => import('@/pages/admin/MembersPage'))
const CategoriesPage = lazy(() => import('@/pages/admin/CategoriesPage'))
const PackagesPage   = lazy(() => import('@/pages/admin/PackagesPage'))
const BookingsPage   = lazy(() => import('@/pages/admin/BookingsPage'))
const PaymentsPage   = lazy(() => import('@/pages/admin/PaymentsPage'))
const ReportsPage    = lazy(() => import('@/pages/admin/ReportsPage'))

// ── Member portal pages (lazy) ────────────────────────────────────────────────
const MemberDashboardPage = lazy(() => import('@/pages/member/MemberDashboardPage'))
const MemberPackagesPage  = lazy(() => import('@/pages/member/MemberPackagesPage'))
const MemberBookingsPage  = lazy(() => import('@/pages/member/MemberBookingsPage'))
const MemberProfilePage   = lazy(() => import('@/pages/member/MemberProfilePage'))

// ── 404 ────────────────────────────────────────────────────────────────────────
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))

function PageLoader() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="flex items-center gap-3">
        <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-bounce [animation-delay:-0.3s]" />
        <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-bounce [animation-delay:-0.15s]" />
        <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-bounce" />
      </div>
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>

        {/* ── Root redirect ───────────────────────────────────────────────── */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* ── Public: Admin login ─────────────────────────────────────────── */}
        <Route path="/login" element={<LoginPage />} />

        {/* ── Public: Member auth ─────────────────────────────────────────── */}
        <Route path="/member/login"    element={<MemberLoginPage />} />
        <Route path="/member/register" element={<MemberRegisterPage />} />

        {/* ── Protected: Admin portal ─────────────────────────────────────── */}
        <Route element={<ProtectedRoute requiredRole="admin" />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin/dashboard"  element={<DashboardPage />} />
            <Route path="/admin/members"    element={<MembersPage />} />
            <Route path="/admin/categories" element={<CategoriesPage />} />
            <Route path="/admin/packages"   element={<PackagesPage />} />
            <Route path="/admin/bookings"   element={<BookingsPage />} />
            <Route path="/admin/payments"   element={<PaymentsPage />} />
            <Route path="/admin/reports"    element={<ReportsPage />} />
          </Route>
        </Route>

        {/* ── Protected: Member portal ─────────────────────────────────────── */}
        <Route element={<ProtectedRoute requiredRole="user" />}>
          <Route element={<MemberLayout />}>
            <Route path="/member/dashboard" element={<MemberDashboardPage />} />
            <Route path="/member/packages"  element={<MemberPackagesPage />} />
            <Route path="/member/bookings"  element={<MemberBookingsPage />} />
            <Route path="/member/profile"   element={<MemberProfilePage />} />
          </Route>
        </Route>

        {/* ── 404 ─────────────────────────────────────────────────────────── */}
        <Route path="*" element={<NotFoundPage />} />

      </Routes>
    </Suspense>
  )
}
