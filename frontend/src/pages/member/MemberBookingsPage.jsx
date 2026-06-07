import { useState, useCallback } from 'react'
import { memberAPI } from '@/api/endpoints'
import { useApi } from '@/hooks/useApi'
import { PageHeader, EmptyState, ErrorState, AlertBanner } from '@/components/ui/index'
import { Table, Thead, Th, Tbody, Tr, Td } from '@/components/ui/Table'
import Pagination from '@/components/ui/Pagination'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import { formatDate, formatCurrency, getPaymentBadge } from '@/utils/helpers'
import { BookOpen, Eye, Tag, Clock, CreditCard, CheckCircle } from 'lucide-react'
import { Link } from 'react-router-dom'

const PAGE_SIZE = 10

const STATUS_TABS = [
  { key: 'all',     label: 'All' },
  { key: 'active',  label: 'Paid' },
  { key: 'partial', label: 'Partial' },
  { key: 'pending', label: 'Pending' },
]

export default function MemberBookingsPage() {
  const [page, setPage]         = useState(1)
  const [tab, setTab]           = useState('all')
  const [detailOpen, setDetailOpen] = useState(false)
  const [selectedId, setSelectedId] = useState(null)

  const fetchBookings = useCallback(
    () => memberAPI.getBookings({ page, page_size: PAGE_SIZE }),
    [page]
  )
  const { data, loading, error, execute: refetch } = useApi(fetchBookings, { deps: [page] })

  const fetchDetail = useCallback(
    () => selectedId ? memberAPI.getBooking(selectedId).then((r) => r.data.data) : Promise.resolve(null),
    [selectedId]
  )
  const { data: detail, loading: detailLoading } = useApi(fetchDetail, {
    deps: [selectedId],
    immediate: !!selectedId,
  })

  const openDetail = (id) => { setSelectedId(id); setDetailOpen(true) }

  // Client-side tab filtering
  const allBookings = data?.data || []
  const filtered = allBookings.filter((b) => {
    if (tab === 'all')     return true
    if (tab === 'active')  return b.payment_status === 'Full Payment'
    if (tab === 'partial') return b.payment_status === 'Partial Payment'
    if (tab === 'pending') return !b.payment_status
    return true
  })
  const total = data?.total || 0

  return (
    <div className="space-y-5 animate-slide-up">
      <PageHeader
        title="My Bookings"
        subtitle={total > 0 ? `${total} total booking${total !== 1 ? 's' : ''}` : 'Your membership bookings'}
        action={
          <Link to="/member/packages"
            className="inline-flex items-center gap-2 bg-emerald-500/10 hover:bg-emerald-500 border border-emerald-500/30 hover:border-emerald-500 text-emerald-400 hover:text-surface-900 font-semibold text-sm px-4 py-2 rounded-lg transition-all">
            + New Booking
          </Link>
        }
      />

      {/* Status tabs */}
      <div className="flex items-center gap-1 bg-surface-800 border border-surface-600 rounded-lg p-1 w-fit">
        {STATUS_TABS.map(({ key, label }) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
              tab === key
                ? 'bg-emerald-500 text-surface-900'
                : 'text-ink-400 hover:text-ink-200'
            }`}>
            {label}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="divide-y divide-surface-700">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex gap-4 px-4 py-4">
                {Array.from({ length: 6 }).map((_, j) => (
                  <div key={j} className={`skeleton h-4 rounded ${j === 0 ? 'w-8' : 'flex-1'}`} />
                ))}
              </div>
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={refetch} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={tab === 'all' ? 'No bookings yet' : `No ${tab} bookings`}
            description={tab === 'all' ? 'Start by browsing our available plans' : 'Switch tabs to see other bookings'}
            action={tab === 'all' && (
              <Link to="/member/packages"
                className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-surface-900 font-semibold text-xs px-4 py-2 rounded-lg transition-all">
                Browse Plans
              </Link>
            )}
          />
        ) : (
          <>
            <Table>
              <Thead>
                <tr>
                  <Th>#</Th>
                  <Th>Plan</Th>
                  <Th>Duration</Th>
                  <Th>Price</Th>
                  <Th>Paid</Th>
                  <Th>Balance</Th>
                  <Th>Status</Th>
                  <Th>Date</Th>
                  <Th></Th>
                </tr>
              </Thead>
              <Tbody>
                {filtered.map((b, i) => {
                  const badge   = getPaymentBadge(b.payment_status)
                  const balance = b.balance_due || 0
                  return (
                    <Tr key={b.id}>
                      <Td><span className="font-mono text-xs text-ink-500">{(page - 1) * PAGE_SIZE + i + 1}</span></Td>
                      <Td>
                        <div>
                          <p className="font-medium text-ink-100 text-sm">{b.package_title}</p>
                          <p className="text-xs text-ink-500">{b.category_name}</p>
                        </div>
                      </Td>
                      <Td>
                        <span className="text-xs font-mono text-ink-400">
                          {b.duration || '—'}
                        </span>
                      </Td>
                      <Td>
                        <span className="font-mono text-sm text-ink-200">
                          {formatCurrency(b.price)}
                        </span>
                      </Td>
                      <Td>
                        <span className="font-mono text-sm font-semibold text-emerald-400">
                          {formatCurrency(b.total_paid)}
                        </span>
                      </Td>
                      <Td>
                        <span className={`font-mono text-sm font-semibold ${balance > 0 ? 'text-rose-400' : 'text-ink-500'}`}>
                          {balance > 0 ? formatCurrency(balance) : '—'}
                        </span>
                      </Td>
                      <Td><span className={badge.className}>{badge.label}</span></Td>
                      <Td>
                        <span className="font-mono text-xs text-ink-400">
                          {formatDate(b.booking_date)}
                        </span>
                      </Td>
                      <Td>
                        <Button variant="ghost" size="sm" icon={Eye} onClick={() => openDetail(b.id)}>
                          View
                        </Button>
                      </Td>
                    </Tr>
                  )
                })}
              </Tbody>
            </Table>
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Detail Modal */}
      <Modal isOpen={detailOpen} onClose={() => setDetailOpen(false)} title={`Booking #${selectedId}`} size="lg">
        {detailLoading || !detail ? (
          <div className="space-y-3 py-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton h-5 rounded" />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Package info */}
            <div className="bg-surface-700 rounded-lg p-4">
              <p className="text-xs text-ink-400 uppercase tracking-wider mb-3">Package</p>
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-ink-100">{detail.package?.title}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="flex items-center gap-1 text-xs text-ink-400">
                      <Tag className="w-3 h-3" />{detail.package?.category?.name}
                    </span>
                    {detail.package?.duration && (
                      <span className="flex items-center gap-1 text-xs text-ink-400">
                        <Clock className="w-3 h-3" />{detail.package.duration}
                      </span>
                    )}
                  </div>
                </div>
                <p className="font-mono text-xl font-bold text-emerald-400">
                  {formatCurrency(detail.package?.price || 0)}
                </p>
              </div>
            </div>

            {/* Payment summary */}
            <div className="bg-surface-700 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs text-ink-400 uppercase tracking-wider">Payment Summary</p>
                <span className={getPaymentBadge(detail.payment_status).className}>
                  {getPaymentBadge(detail.payment_status).label}
                </span>
              </div>

              {detail.payments?.length > 0 ? (
                <div className="space-y-2">
                  {detail.payments.map((p) => (
                    <div key={p.id} className="flex items-center justify-between py-1.5 border-b border-surface-600 last:border-0">
                      <div>
                        <p className="text-xs font-medium text-ink-200">{p.payment_type}</p>
                        <p className="text-xs text-ink-500 font-mono">{formatDate(p.payment_date)}</p>
                      </div>
                      <p className="font-mono text-sm font-semibold text-emerald-400">
                        {formatCurrency(p.amount)}
                      </p>
                    </div>
                  ))}
                  <div className="pt-2 space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-ink-400">Total Paid</p>
                      <p className="font-mono text-sm font-semibold text-ink-100">
                        {formatCurrency(detail.total_paid || 0)}
                      </p>
                    </div>
                    {detail.payment_status !== 'Full Payment' && (
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-rose-400">Balance Due</p>
                        <p className="font-mono text-sm font-semibold text-rose-400">
                          {formatCurrency((detail.package?.price || 0) - (detail.total_paid || 0))}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 py-2">
                  <CreditCard className="w-4 h-4 text-ink-500" />
                  <p className="text-sm text-ink-400">
                    No payments recorded yet. Please contact the gym desk.
                  </p>
                </div>
              )}
            </div>

            {/* Booked on */}
            <p className="text-xs text-ink-500 text-center font-mono">
              Booked on {formatDate(detail.booking_date)}
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}
