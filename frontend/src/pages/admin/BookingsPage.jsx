import { useState, useCallback } from 'react'
import { bookingsAPI } from '@/api/endpoints'
import { useApi } from '@/hooks/useApi'
import { PageHeader, EmptyState, ErrorState, TableSkeleton, AlertBanner } from '@/components/ui/index'
import { Table, Thead, Th, Tbody, Tr, Td } from '@/components/ui/Table'
import Pagination from '@/components/ui/Pagination'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import { formatDate, formatCurrency, getPaymentBadge, getInitials } from '@/utils/helpers'
import { Search, Eye } from 'lucide-react'

const PAGE_SIZE = 20
const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'new', label: 'New' },
  { key: 'partial', label: 'Partial' },
  { key: 'full', label: 'Paid' },
]

export default function BookingsPage() {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [detailOpen, setDetailOpen] = useState(false)
  const [selectedId, setSelectedId] = useState(null)

  const fetchBookings = useCallback(
    () => bookingsAPI.list({ page, page_size: PAGE_SIZE, status, search: search || undefined }),
    [page, status, search]
  )
  const { data, loading, error, execute: refetch } = useApi(fetchBookings, { deps: [page, status, search] })

  const fetchDetail = useCallback(
    () => selectedId ? bookingsAPI.getById(selectedId).then((r) => r.data.data) : Promise.resolve(null),
    [selectedId]
  )
  const { data: detail, loading: detailLoading } = useApi(fetchDetail, { deps: [selectedId], immediate: !!selectedId })

  const openDetail = (id) => { setSelectedId(id); setDetailOpen(true) }
  const handleSearch = (e) => { e.preventDefault(); setSearch(searchInput); setPage(1) }

  const bookings = data?.data || []
  const total = data?.total || 0

  return (
    <div className="space-y-5 animate-slide-up">
      <PageHeader
        title="Bookings"
        subtitle={total > 0 ? `${total} total bookings` : 'Track all gym memberships'}
      />

      {/* Status Tabs */}
      <div className="flex items-center gap-1 bg-surface-800 border border-surface-600 rounded-lg p-1 w-fit">
        {STATUS_TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => { setStatus(key); setPage(1) }}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
              status === key
                ? 'bg-amber-500 text-surface-900'
                : 'text-ink-400 hover:text-ink-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-2 max-w-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-400" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search member name or email…"
            className="input-base pl-9 py-2 text-xs"
          />
        </div>
        <Button type="submit" variant="secondary" size="sm">Search</Button>
        {search && <Button variant="ghost" size="sm" onClick={() => { setSearch(''); setSearchInput(''); setPage(1) }}>Clear</Button>}
      </form>

      <div className="card overflow-hidden">
        {loading ? <TableSkeleton rows={8} cols={7} /> :
         error ? <ErrorState message={error} onRetry={refetch} /> :
         bookings.length === 0 ? (
           <EmptyState title="No bookings found" description="Bookings will appear here once members subscribe" />
         ) : (
           <>
             <Table>
               <Thead>
                 <tr>
                   <Th>#</Th>
                   <Th>Member</Th>
                   <Th>Package</Th>
                   <Th>Category</Th>
                   <Th>Total Paid</Th>
                   <Th>Status</Th>
                   <Th>Date</Th>
                   <Th></Th>
                 </tr>
               </Thead>
               <Tbody>
                 {bookings.map((b, i) => {
                   const badge = getPaymentBadge(b.payment_status)
                   return (
                     <Tr key={b.id}>
                       <Td><span className="font-mono text-xs text-ink-500">{b.id}</span></Td>
                       <Td>
                         <div className="flex items-center gap-2">
                           <div className="w-6 h-6 rounded bg-surface-600 flex items-center justify-center text-xs font-mono font-semibold text-ink-300">
                             {getInitials(b.user?.first_name, b.user?.last_name)}
                           </div>
                           <span className="font-medium text-ink-100 text-xs">
                             {b.user?.first_name} {b.user?.last_name || ''}
                           </span>
                         </div>
                       </Td>
                       <Td><span className="text-xs text-ink-300">{b.package?.title}</span></Td>
                       <Td><span className="text-xs text-ink-400">{b.package?.category?.name}</span></Td>
                       <Td>
                         <span className="font-mono text-sm font-semibold text-emerald-400">
                           {formatCurrency(b.total_paid || 0)}
                         </span>
                         <span className="text-xs text-ink-500 ml-1">
                           / {formatCurrency(b.package?.price || 0)}
                         </span>
                       </Td>
                       <Td><span className={badge.className}>{badge.label}</span></Td>
                       <Td><span className="font-mono text-xs text-ink-400">{formatDate(b.booking_date)}</span></Td>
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
            {[...Array(5)].map((_, i) => (
              <div key={i} className="skeleton h-5 rounded" />
            ))}
          </div>
        ) : (
          <div className="space-y-5">
            {/* Member */}
            <div className="bg-surface-700 rounded-lg p-4">
              <p className="text-xs text-ink-400 uppercase tracking-wider mb-2">Member</p>
              <p className="font-medium text-ink-100">{detail.user?.first_name} {detail.user?.last_name}</p>
              <p className="text-sm text-ink-400">{detail.user?.email}</p>
              {detail.user?.mobile && <p className="text-xs text-ink-500 font-mono">{detail.user.mobile}</p>}
            </div>

            {/* Package */}
            <div className="bg-surface-700 rounded-lg p-4">
              <p className="text-xs text-ink-400 uppercase tracking-wider mb-2">Package</p>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-ink-100">{detail.package?.title}</p>
                  <p className="text-xs text-ink-400">{detail.package?.category?.name} · {detail.package?.duration}</p>
                </div>
                <p className="font-mono text-lg font-semibold text-amber-400">{formatCurrency(detail.package?.price)}</p>
              </div>
            </div>

            {/* Payment status */}
            <div className="bg-surface-700 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs text-ink-400 uppercase tracking-wider">Payments</p>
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
                      <p className="font-mono text-sm font-semibold text-emerald-400">{formatCurrency(p.amount)}</p>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-2">
                    <p className="text-xs text-ink-400 font-medium">Total Paid</p>
                    <p className="font-mono text-sm font-semibold text-ink-100">{formatCurrency(detail.total_paid)}</p>
                  </div>
                  {detail.payment_status !== 'Full Payment' && (
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-rose-400 font-medium">Balance</p>
                      <p className="font-mono text-sm font-semibold text-rose-400">
                        {formatCurrency((detail.package?.price || 0) - (detail.total_paid || 0))}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-ink-500">No payments recorded yet</p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
