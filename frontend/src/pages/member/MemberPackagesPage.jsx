import { useState, useCallback } from 'react'
import { memberAPI, categoriesAPI } from '@/api/endpoints'
import { useApi, useMutation } from '@/hooks/useApi'
import { PageHeader, EmptyState, ErrorState, AlertBanner } from '@/components/ui/index'
import Pagination from '@/components/ui/Pagination'
import { formatCurrency } from '@/utils/helpers'
import { Package, CheckCircle, Loader2, Tag, Clock } from 'lucide-react'

const PAGE_SIZE = 12

export default function MemberPackagesPage() {
  const [page, setPage]         = useState(1)
  const [catFilter, setCatFilter] = useState('')
  const [bookingPkgId, setBookingPkgId] = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })

  const fetchPkgs = useCallback(
    () => memberAPI.getPackages({ page, page_size: PAGE_SIZE, category_id: catFilter || undefined }),
    [page, catFilter]
  )
  const { data, loading, error, execute: refetch } = useApi(fetchPkgs, { deps: [page, catFilter] })
  const { data: cats } = useApi(() => categoriesAPI.list({ page_size: 200 }))
  const { mutate: createBooking, loading: booking } = useMutation((pkgId) =>
    memberAPI.createBooking({ package_id: pkgId })
  )

  const flash = (type, text) => {
    setMsg({ type, text })
    setTimeout(() => setMsg({ type: '', text: '' }), 4000)
  }

  const handleBook = async (pkg) => {
    setBookingPkgId(pkg.id)
    try {
      await createBooking(pkg.id)
      flash('success', `"${pkg.title}" booked! Visit My Bookings to track it.`)
    } catch (e) {
      flash('error', e?.response?.data?.detail || 'Booking failed. Please try again.')
    } finally {
      setBookingPkgId(null)
    }
  }

  const packages = data?.data || []
  const total    = data?.total || 0
  const categories = cats?.data || []

  return (
    <div className="space-y-6 animate-slide-up">
      <PageHeader
        title="Browse Plans"
        subtitle="Choose the perfect membership package for your goals"
      />

      <AlertBanner
        type={msg.type || 'info'}
        message={msg.text}
        onClose={() => setMsg({ type: '', text: '' })}
      />

      {/* Category filter pills */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => { setCatFilter(''); setPage(1) }}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all border ${
            !catFilter
              ? 'bg-emerald-500 text-surface-900 border-emerald-500'
              : 'border-surface-500 text-ink-400 hover:border-emerald-500/50 hover:text-emerald-400'
          }`}
        >
          All Plans
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => { setCatFilter(c.id); setPage(1) }}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all border ${
              catFilter === c.id
                ? 'bg-emerald-500 text-surface-900 border-emerald-500'
                : 'border-surface-500 text-ink-400 hover:border-emerald-500/50 hover:text-emerald-400'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Results count */}
      {!loading && total > 0 && (
        <p className="text-xs text-ink-500 font-mono">{total} plan{total !== 1 ? 's' : ''} available</p>
      )}

      {/* Package grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card p-5 space-y-4">
              <div className="skeleton h-4 w-3/4 rounded" />
              <div className="skeleton h-3 w-1/2 rounded" />
              <div className="skeleton h-8 w-1/3 rounded" />
              <div className="skeleton h-3 w-full rounded" />
              <div className="skeleton h-3 w-5/6 rounded" />
              <div className="skeleton h-9 w-full rounded-lg" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="card"><ErrorState message={error} onRetry={refetch} /></div>
      ) : packages.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No plans available"
            description={catFilter ? 'No plans in this category yet' : 'No active plans available right now'}
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {packages.map((pkg) => (
              <PlanCard
                key={pkg.id}
                pkg={pkg}
                onBook={handleBook}
                isBooking={booking && bookingPkgId === pkg.id}
              />
            ))}
          </div>
          <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}

function PlanCard({ pkg, onBook, isBooking }) {
  return (
    <div className="card p-5 flex flex-col hover:shadow-card-hover transition-shadow duration-200 group">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
          <Package className="w-5 h-5 text-emerald-400" />
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="badge-full text-xs">{pkg.package_type_name}</span>
        </div>
      </div>

      {/* Title */}
      <h3 className="font-display font-semibold text-ink-100 mb-1 group-hover:text-emerald-300 transition-colors">
        {pkg.title}
      </h3>

      {/* Meta */}
      <div className="flex items-center gap-3 mb-3">
        <span className="flex items-center gap-1 text-xs text-ink-400">
          <Tag className="w-3 h-3" />
          {pkg.category_name}
        </span>
        {pkg.duration && (
          <span className="flex items-center gap-1 text-xs text-ink-400">
            <Clock className="w-3 h-3" />
            {pkg.duration}
          </span>
        )}
      </div>

      {/* Price */}
      <div className="mb-4">
        <span className="font-mono text-2xl font-bold text-emerald-400">
          {formatCurrency(pkg.price)}
        </span>
        {pkg.duration && (
          <span className="text-xs text-ink-500 ml-1">/ {pkg.duration}</span>
        )}
      </div>

      {/* Description */}
      {pkg.description && (
        <p className="text-xs text-ink-400 leading-relaxed mb-4 flex-1 line-clamp-3">
          {pkg.description}
        </p>
      )}

      {/* Spacer */}
      <div className="flex-1" />

      {/* Book button */}
      <button
        onClick={() => onBook(pkg)}
        disabled={isBooking}
        className="w-full mt-auto flex items-center justify-center gap-2 bg-emerald-500/10 hover:bg-emerald-500 border border-emerald-500/30 hover:border-emerald-500 text-emerald-400 hover:text-surface-900 font-semibold text-sm py-2.5 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isBooking ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <CheckCircle className="w-4 h-4" />
        )}
        {isBooking ? 'Booking…' : 'Book This Plan'}
      </button>
    </div>
  )
}
