import { useState } from 'react'
import { reportsAPI } from '@/api/endpoints'
import { useMutation } from '@/hooks/useApi'
import { PageHeader, EmptyState, ErrorState, AlertBanner } from '@/components/ui/index'
import { Table, Thead, Th, Tbody, Tr, Td } from '@/components/ui/Table'
import Button from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { formatDate, formatCurrency, getPaymentBadge, getInitials, toInputDate } from '@/utils/helpers'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell
} from 'recharts'
import { FileText, Users, BookOpen, Download } from 'lucide-react'
import { format, parseISO, subDays } from 'date-fns'

const TABS = [
  { key: 'bookings',       label: 'Booking Report',      icon: BookOpen },
  { key: 'registrations',  label: 'Registration Report',  icon: Users },
]

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-surface-700 border border-surface-500 rounded-lg px-3 py-2 text-xs">
        <p className="text-ink-300 mb-1">{label}</p>
        {payload.map((p) => (
          <p key={p.name} className="font-mono text-amber-400">{p.value} {p.name}</p>
        ))}
      </div>
    )
  }
  return null
}

export default function ReportsPage() {
  const [tab, setTab] = useState('bookings')
  const [fromDate, setFromDate] = useState(toInputDate(subDays(new Date(), 30)))
  const [toDate, setToDate] = useState(toInputDate(new Date()))
  const [results, setResults] = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })

  const { mutate: fetchBookingReport, loading: loadingBookings } = useMutation(
    (f, t) => reportsAPI.bookings(f, t).then((r) => r.data.data)
  )
  const { mutate: fetchRegReport, loading: loadingRegs } = useMutation(
    (f, t) => reportsAPI.registrations(f, t).then((r) => r.data.data)
  )

  const isLoading = loadingBookings || loadingRegs

  const handleGenerate = async () => {
    if (!fromDate || !toDate) {
      setMsg({ type: 'error', text: 'Please select both from and to dates' })
      return
    }
    if (fromDate > toDate) {
      setMsg({ type: 'error', text: 'From date must be before to date' })
      return
    }
    setMsg({ type: '', text: '' })
    setResults(null)
    try {
      if (tab === 'bookings') {
        const data = await fetchBookingReport(fromDate, toDate)
        setResults({ type: 'bookings', data })
      } else {
        const data = await fetchRegReport(fromDate, toDate)
        setResults({ type: 'registrations', data })
      }
    } catch (e) {
      setMsg({ type: 'error', text: e?.response?.data?.detail || 'Failed to generate report' })
    }
  }

  // Build chart data from results
  const chartData = (() => {
    if (!results?.data?.length) return []
    if (results.type === 'bookings') {
      // Group by date
      const map = {}
      results.data.forEach((b) => {
        const d = format(parseISO(b.booking_date), 'dd MMM')
        map[d] = (map[d] || 0) + 1
      })
      return Object.entries(map).map(([date, bookings]) => ({ date, bookings }))
    } else {
      const map = {}
      results.data.forEach((u) => {
        const d = format(parseISO(u.created_at), 'dd MMM')
        map[d] = (map[d] || 0) + 1
      })
      return Object.entries(map).map(([date, members]) => ({ date, members }))
    }
  })()

  // Summary stats
  const summaryStats = (() => {
    if (!results?.data?.length) return null
    if (results.type === 'bookings') {
      const paid = results.data.filter((b) => b.payment_status === 'Full Payment').length
      const partial = results.data.filter((b) => b.payment_status === 'Partial Payment').length
      const newB = results.data.filter((b) => !b.payment_status).length
      const revenue = results.data.reduce((acc, b) => acc + (b.total_paid || 0), 0)
      return [
        { label: 'Total Bookings', value: results.data.length, color: 'text-sky-400' },
        { label: 'Fully Paid', value: paid, color: 'text-emerald-400' },
        { label: 'Partial', value: partial, color: 'text-amber-400' },
        { label: 'Pending', value: newB, color: 'text-rose-400' },
        { label: 'Revenue Collected', value: formatCurrency(revenue), color: 'text-amber-400' },
      ]
    } else {
      return [
        { label: 'New Members', value: results.data.length, color: 'text-emerald-400' },
      ]
    }
  })()

  return (
    <div className="space-y-5 animate-slide-up">
      <PageHeader
        title="Reports"
        subtitle="Generate date-range reports for bookings and registrations"
      />

      <AlertBanner
        type={msg.type || 'info'}
        message={msg.text}
        onClose={() => setMsg({ type: '', text: '' })}
      />

      {/* Report Type Tabs */}
      <div className="flex items-center gap-1 bg-surface-800 border border-surface-600 rounded-lg p-1 w-fit">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => { setTab(key); setResults(null) }}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
              tab === key ? 'bg-amber-500 text-surface-900' : 'text-ink-400 hover:text-ink-200'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Date Range Picker */}
      <div className="card p-5">
        <p className="text-xs font-medium text-ink-400 uppercase tracking-wider mb-4">Date Range</p>
        <div className="flex flex-wrap items-end gap-4">
          <Input
            label="From Date"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            max={toDate}
            containerClassName="w-44"
          />
          <Input
            label="To Date"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            min={fromDate}
            max={toInputDate(new Date())}
            containerClassName="w-44"
          />
          <Button
            icon={FileText}
            loading={isLoading}
            onClick={handleGenerate}
            className="mb-0.5"
          >
            Generate Report
          </Button>
        </div>
      </div>

      {/* Results */}
      {results && (
        <div className="space-y-4 animate-slide-up">
          {/* Summary Stats */}
          {summaryStats && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {summaryStats.map(({ label, value, color }) => (
                <div key={label} className="card p-4">
                  <p className="text-xs text-ink-400 mb-1">{label}</p>
                  <p className={`font-mono text-xl font-semibold tabular-nums ${color}`}>{value}</p>
                </div>
              ))}
            </div>
          )}

          {/* Chart */}
          {chartData.length > 1 && (
            <div className="card p-5">
              <p className="text-xs font-medium text-ink-400 uppercase tracking-wider mb-4">
                Daily Trend
              </p>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData} barSize={20}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2e3138" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#6b7280', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#6b7280', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(251,191,36,0.05)' }} />
                  <Bar
                    dataKey={results.type === 'bookings' ? 'bookings' : 'members'}
                    radius={[4, 4, 0, 0]}
                    fill="#f59e0b"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Data Table */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-surface-600">
              <p className="text-sm font-medium text-ink-200">
                {results.data.length} {results.type === 'bookings' ? 'bookings' : 'registrations'} found
              </p>
              <p className="text-xs text-ink-500 font-mono">{fromDate} → {toDate}</p>
            </div>

            {results.data.length === 0 ? (
              <EmptyState
                title="No data in selected range"
                description="Try expanding the date range"
              />
            ) : results.type === 'bookings' ? (
              <Table>
                <Thead>
                  <tr>
                    <Th>ID</Th>
                    <Th>Member</Th>
                    <Th>Package</Th>
                    <Th>Paid</Th>
                    <Th>Status</Th>
                    <Th>Date</Th>
                  </tr>
                </Thead>
                <Tbody>
                  {results.data.map((b) => {
                    const badge = getPaymentBadge(b.payment_status)
                    return (
                      <Tr key={b.id}>
                        <Td><span className="font-mono text-xs text-ink-500">#{b.id}</span></Td>
                        <Td>
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded bg-surface-600 flex items-center justify-center text-xs font-mono font-semibold text-ink-300">
                              {getInitials(b.user?.first_name, b.user?.last_name)}
                            </div>
                            <div>
                              <p className="text-xs font-medium text-ink-100">
                                {b.user?.first_name} {b.user?.last_name}
                              </p>
                              <p className="text-xs text-ink-500">{b.user?.email}</p>
                            </div>
                          </div>
                        </Td>
                        <Td>
                          <div>
                            <p className="text-xs text-ink-200">{b.package?.title}</p>
                            <p className="text-xs text-ink-500">{b.package?.category?.name}</p>
                          </div>
                        </Td>
                        <Td>
                          <span className="font-mono text-sm font-semibold text-emerald-400">
                            {formatCurrency(b.total_paid || 0)}
                          </span>
                          <span className="text-xs text-ink-500 ml-1">
                            / {formatCurrency(b.package?.price || 0)}
                          </span>
                        </Td>
                        <Td><span className={badge.className}>{badge.label}</span></Td>
                        <Td>
                          <span className="font-mono text-xs text-ink-400">
                            {formatDate(b.booking_date)}
                          </span>
                        </Td>
                      </Tr>
                    )
                  })}
                </Tbody>
              </Table>
            ) : (
              <Table>
                <Thead>
                  <tr>
                    <Th>#</Th>
                    <Th>Name</Th>
                    <Th>Email</Th>
                    <Th>Mobile</Th>
                    <Th>Location</Th>
                    <Th>Joined</Th>
                  </tr>
                </Thead>
                <Tbody>
                  {results.data.map((u, i) => (
                    <Tr key={u.id}>
                      <Td><span className="font-mono text-xs text-ink-500">{i + 1}</span></Td>
                      <Td>
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded bg-surface-600 flex items-center justify-center text-xs font-mono font-semibold text-ink-300">
                            {getInitials(u.first_name, u.last_name)}
                          </div>
                          <span className="font-medium text-ink-100 text-xs">
                            {u.first_name} {u.last_name || ''}
                          </span>
                        </div>
                      </Td>
                      <Td><span className="text-xs text-ink-300">{u.email}</span></Td>
                      <Td><span className="font-mono text-xs text-ink-400">{u.mobile || '—'}</span></Td>
                      <Td>
                        <span className="text-xs text-ink-400">
                          {[u.city, u.state].filter(Boolean).join(', ') || '—'}
                        </span>
                      </Td>
                      <Td>
                        <span className="font-mono text-xs text-ink-400">
                          {formatDate(u.created_at)}
                        </span>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
