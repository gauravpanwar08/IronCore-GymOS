import { adminAPI } from '@/api/endpoints'
import { useApi } from '@/hooks/useApi'
import { PageHeader, StatCard, CardSkeleton, ErrorState } from '@/components/ui/index'
import {
  Users, Package, BookOpen, CreditCard,
  AlertCircle, Clock, CheckCircle
} from 'lucide-react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'

const COLORS = ['#38bdf8', '#fbbf24', '#34d399']

const CustomTooltip = ({ active, payload }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-surface-700 border border-surface-500 rounded-lg px-3 py-2 text-xs">
        <p className="text-ink-200 font-medium">{payload[0].name}</p>
        <p className="font-mono text-amber-400">{payload[0].value}</p>
      </div>
    )
  }
  return null
}

export default function DashboardPage() {
  const { data: stats, loading, error, execute: refetch } = useApi(
    () => adminAPI.getDashboard().then((r) => r.data.data)
  )

  if (loading) return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle="Overview of your gym operations" />
      <CardSkeleton count={4} />
      <CardSkeleton count={3} />
    </div>
  )

  if (error) return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" />
      <div className="card"><ErrorState message={error} onRetry={refetch} /></div>
    </div>
  )

  if (!stats) return null

  const bookingChart = [
    { name: 'New', value: stats.new_bookings },
    { name: 'Partial', value: stats.partial_payment_bookings },
    { name: 'Paid', value: stats.full_payment_bookings },
  ].filter((d) => d.value > 0)

  return (
    <div className="space-y-6 animate-slide-up">
      <PageHeader
        title="Dashboard"
        subtitle="Real-time overview of gym operations"
      />

      {/* Top stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Members"
          value={stats.total_bookings}
          icon={Users}
          accent="sky"
        />
        <StatCard
          label="Active Plans"
          value={stats.total_packages}
          icon={Package}
          accent="amber"
        />
        <StatCard
          label="Total Bookings"
          value={stats.total_bookings}
          icon={BookOpen}
          accent="emerald"
        />
        <StatCard
          label="Categories"
          value={stats.total_categories}
          icon={CreditCard}
          accent="rose"
        />
      </div>

      {/* Second row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Booking status cards */}
        <div className="lg:col-span-2 grid grid-cols-3 gap-4">
          <div className="card p-5">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-7 h-7 rounded-lg bg-sky-500/10 flex items-center justify-center">
                <Clock className="w-3.5 h-3.5 text-sky-400" />
              </div>
              <p className="text-xs text-ink-400 uppercase tracking-wider font-medium">New</p>
            </div>
            <p className="font-mono text-3xl font-semibold text-sky-400 tabular-nums">
              {stats.new_bookings}
            </p>
            <p className="text-xs text-ink-500 mt-1">Awaiting payment</p>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <p className="text-xs text-ink-400 uppercase tracking-wider font-medium">Partial</p>
            </div>
            <p className="font-mono text-3xl font-semibold text-amber-400 tabular-nums">
              {stats.partial_payment_bookings}
            </p>
            <p className="text-xs text-ink-500 mt-1">Balance pending</p>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <p className="text-xs text-ink-400 uppercase tracking-wider font-medium">Paid</p>
            </div>
            <p className="font-mono text-3xl font-semibold text-emerald-400 tabular-nums">
              {stats.full_payment_bookings}
            </p>
            <p className="text-xs text-ink-500 mt-1">Fully cleared</p>
          </div>

          {/* Catalog summary */}
          <div className="col-span-3 card p-5">
            <p className="text-xs font-medium text-ink-400 uppercase tracking-wider mb-4">Catalog</p>
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Categories', value: stats.total_categories },
                { label: 'Package Types', value: stats.total_package_types },
                { label: 'Packages', value: stats.total_packages },
              ].map(({ label, value }) => (
                <div key={label} className="bg-surface-700 rounded-lg px-4 py-3">
                  <p className="font-mono text-xl font-semibold text-ink-100 tabular-nums">{value}</p>
                  <p className="text-xs text-ink-400 mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Pie chart */}
        <div className="card p-5">
          <p className="text-xs font-medium text-ink-400 uppercase tracking-wider mb-4">
            Payment Distribution
          </p>
          {bookingChart.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={bookingChart}
                  cx="50%"
                  cy="45%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {bookingChart.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(v) => (
                    <span className="text-xs text-ink-300">{v}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-40 text-sm text-ink-500">
              No booking data yet
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
