import { memberAPI, categoriesAPI } from '@/api/endpoints'
import { useApi } from '@/hooks/useApi'
import { PageHeader, CardSkeleton, ErrorState } from '@/components/ui/index'
import { formatCurrency, getPaymentBadge, formatDate } from '@/utils/helpers'
import useAuthStore from '@/context/authStore'
import {
  BookOpen, CreditCard, Clock, CheckCircle,
  AlertCircle, TrendingUp, Package, ArrowRight
} from 'lucide-react'
import { Link } from 'react-router-dom'

function StatCard({ label, value, icon: Icon, accent, sub }) {
  const accents = {
    sky:     'text-sky-400 bg-sky-500/10',
    emerald: 'text-emerald-400 bg-emerald-500/10',
    amber:   'text-amber-400 bg-amber-500/10',
    rose:    'text-rose-400 bg-rose-500/10',
  }
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between mb-4">
        <p className="text-xs font-medium text-ink-400 uppercase tracking-wider">{label}</p>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${accents[accent]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="font-mono text-3xl font-semibold text-ink-100 tabular-nums">{value}</p>
      {sub && <p className="text-xs text-ink-500 mt-1">{sub}</p>}
    </div>
  )
}

export default function MemberDashboardPage() {
  const user = useAuthStore((s) => s.user)
  const firstName = user?.first_name || user?.name?.split(' ')[0] || 'Member'

  const { data: stats, loading, error, execute: refetch } = useApi(
    () => memberAPI.getDashboard().then((r) => r.data.data)
  )
  const { data: recentBookings } = useApi(
    () => memberAPI.getBookings({ page: 1, page_size: 3 }).then((r) => r.data)
  )

  if (loading) return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" />
      <CardSkeleton count={4} />
      <CardSkeleton count={2} />
    </div>
  )

  if (error) return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" />
      <div className="card"><ErrorState message={error} onRetry={refetch} /></div>
    </div>
  )

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Greeting */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-ink-100">
            Welcome back, {firstName} 👋
          </h1>
          <p className="text-sm text-ink-400 mt-0.5">Here's an overview of your membership</p>
        </div>
        <Link to="/member/packages"
          className="hidden sm:flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-surface-900 font-semibold text-sm px-4 py-2 rounded-lg transition-all">
          <Package className="w-3.5 h-3.5" />
          Browse Plans
        </Link>
      </div>

      {/* Stats grid */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Bookings"  value={stats.total_bookings}   icon={BookOpen}     accent="sky" />
          <StatCard label="Active Plans"    value={stats.active_bookings}  icon={CheckCircle}  accent="emerald" />
          <StatCard label="Pending Payment" value={stats.pending_bookings} icon={Clock}        accent="amber" />
          <StatCard label="Total Spent"     value={formatCurrency(stats.total_spent)} icon={TrendingUp} accent="rose" />
        </div>
      )}

      {/* Status breakdown + recent bookings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Status breakdown */}
        {stats && (
          <div className="card p-5">
            <p className="text-xs font-medium text-ink-400 uppercase tracking-wider mb-4">
              Payment Status
            </p>
            <div className="space-y-3">
              {[
                { label: 'Fully Paid',       value: stats.active_bookings,  color: 'bg-emerald-500', text: 'text-emerald-400' },
                { label: 'Partial Payment',  value: stats.partial_bookings, color: 'bg-amber-500',   text: 'text-amber-400' },
                { label: 'Pending',          value: stats.pending_bookings, color: 'bg-sky-500',     text: 'text-sky-400' },
              ].map(({ label, value, color, text }) => {
                const total = stats.total_bookings || 1
                const pct = Math.round((value / total) * 100)
                return (
                  <div key={label}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-ink-400">{label}</span>
                      <span className={`text-xs font-mono font-semibold ${text}`}>{value}</span>
                    </div>
                    <div className="h-1.5 bg-surface-600 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Recent bookings */}
        <div className="lg:col-span-2 card p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs font-medium text-ink-400 uppercase tracking-wider">
              Recent Bookings
            </p>
            <Link to="/member/bookings"
              className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {!recentBookings?.data?.length ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <BookOpen className="w-8 h-8 text-ink-500 mb-2" />
              <p className="text-sm text-ink-400 mb-3">No bookings yet</p>
              <Link to="/member/packages"
                className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors">
                Browse available plans →
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recentBookings.data.map((b) => {
                const badge = getPaymentBadge(b.payment_status)
                return (
                  <div key={b.id}
                    className="flex items-center justify-between p-3 bg-surface-700 rounded-lg hover:bg-surface-600/70 transition-colors">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink-100 truncate">{b.package_title}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-ink-500">{b.category_name}</span>
                        {b.duration && (
                          <>
                            <span className="text-ink-600">·</span>
                            <span className="text-xs text-ink-500">{b.duration}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-4">
                      <span className={badge.className}>{badge.label}</span>
                      <p className="text-xs text-ink-500 font-mono mt-1">{formatDate(b.booking_date)}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* CTA if no bookings */}
      {stats?.total_bookings === 0 && (
        <div className="card p-8 text-center border-emerald-500/20 bg-emerald-500/5">
          <div className="w-12 h-12 rounded-full bg-emerald-500/15 flex items-center justify-center mx-auto mb-4">
            <Package className="w-6 h-6 text-emerald-400" />
          </div>
          <h3 className="font-display font-semibold text-ink-100 mb-2">Start your fitness journey</h3>
          <p className="text-sm text-ink-400 mb-4">
            Browse our plans and book your first membership
          </p>
          <Link to="/member/packages"
            className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-surface-900 font-semibold text-sm px-5 py-2.5 rounded-lg transition-all">
            <Package className="w-4 h-4" />
            Browse Plans
          </Link>
        </div>
      )}
    </div>
  )
}
