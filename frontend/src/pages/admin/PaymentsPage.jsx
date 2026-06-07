import { useState, useCallback } from 'react'
import { bookingsAPI } from '@/api/endpoints'
import { useApi, useMutation } from '@/hooks/useApi'
import { PageHeader, EmptyState, ErrorState, TableSkeleton, AlertBanner } from '@/components/ui/index'
import { Table, Thead, Th, Tbody, Tr, Td } from '@/components/ui/Table'
import Pagination from '@/components/ui/Pagination'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import { Input, Select } from '@/components/ui/Input'
import { formatDate, formatCurrency, getPaymentBadge, getInitials } from '@/utils/helpers'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CreditCard, Search } from 'lucide-react'

const PAGE_SIZE = 20

const paySchema = z.object({
  payment_type: z.enum(['Partial Payment', 'Full Payment']),
  amount: z.coerce.number().positive('Amount must be positive').optional(),
}).superRefine((d, ctx) => {
  if (d.payment_type === 'Partial Payment' && !d.amount) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Amount is required for partial payment', path: ['amount'] })
  }
})

export default function PaymentsPage() {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('new')
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [payModal, setPayModal] = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })

  const fetchBookings = useCallback(
    () => bookingsAPI.list({ page, page_size: PAGE_SIZE, status, search: search || undefined }),
    [page, status, search]
  )
  const { data, loading, error, execute: refetch } = useApi(fetchBookings, { deps: [page, status, search] })
  const { mutate: recordPayment, loading: paying } = useMutation(
    (id, d) => bookingsAPI.recordPayment(id, d)
  )

  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm({
    resolver: zodResolver(paySchema),
    defaultValues: { payment_type: 'Full Payment' },
  })

  const paymentType = watch('payment_type')
  const flash = (type, text) => { setMsg({ type, text }); setTimeout(() => setMsg({ type: '', text: '' }), 3000) }

  const openPay = (booking) => { setPayModal(booking); reset() }

  const onPay = async (formData) => {
    try {
      await recordPayment(payModal.id, {
        booking_id: payModal.id,
        payment_type: formData.payment_type,
        amount: formData.payment_type === 'Partial Payment' ? formData.amount : undefined,
      })
      flash('success', `Payment recorded for ${payModal.user?.first_name}`)
      setPayModal(null)
      refetch()
    } catch (e) {
      flash('error', e?.response?.data?.detail || 'Payment failed')
    }
  }

  const bookings = data?.data || []
  const total = data?.total || 0
  const STATUS_TABS = [
    { key: 'new', label: 'Pending' },
    { key: 'partial', label: 'Partial' },
    { key: 'full', label: 'Paid' },
    { key: 'all', label: 'All' },
  ]

  return (
    <div className="space-y-5 animate-slide-up">
      <PageHeader
        title="Payments"
        subtitle="Process and track membership payments"
      />

      <AlertBanner type={msg.type || 'info'} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-surface-800 border border-surface-600 rounded-lg p-1 w-fit">
        {STATUS_TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => { setStatus(key); setPage(1) }}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
              status === key ? 'bg-amber-500 text-surface-900' : 'text-ink-400 hover:text-ink-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Search */}
      <form onSubmit={(e) => { e.preventDefault(); setSearch(searchInput); setPage(1) }} className="flex gap-2 max-w-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-400" />
          <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search member…" className="input-base pl-9 py-2 text-xs" />
        </div>
        <Button type="submit" variant="secondary" size="sm">Search</Button>
        {search && <Button variant="ghost" size="sm" onClick={() => { setSearch(''); setSearchInput(''); setPage(1) }}>Clear</Button>}
      </form>

      <div className="card overflow-hidden">
        {loading ? <TableSkeleton rows={8} cols={7} /> :
         error ? <ErrorState message={error} onRetry={refetch} /> :
         bookings.length === 0 ? (
           <EmptyState title="No bookings found" description="Switch tabs to view different payment statuses" />
         ) : (
           <>
             <Table>
               <Thead>
                 <tr>
                   <Th>ID</Th>
                   <Th>Member</Th>
                   <Th>Package</Th>
                   <Th>Plan Price</Th>
                   <Th>Paid</Th>
                   <Th>Balance</Th>
                   <Th>Status</Th>
                   <Th></Th>
                 </tr>
               </Thead>
               <Tbody>
                 {bookings.map((b) => {
                   const balance = (b.package?.price || 0) - (b.total_paid || 0)
                   const badge = getPaymentBadge(b.payment_status)
                   const canPay = b.payment_status !== 'Full Payment'
                   return (
                     <Tr key={b.id}>
                       <Td><span className="font-mono text-xs text-ink-500">#{b.id}</span></Td>
                       <Td>
                         <div className="flex items-center gap-2">
                           <div className="w-6 h-6 rounded bg-surface-600 flex items-center justify-center text-xs font-mono font-semibold text-ink-300">
                             {getInitials(b.user?.first_name, b.user?.last_name)}
                           </div>
                           <div>
                             <p className="text-xs font-medium text-ink-100">{b.user?.first_name} {b.user?.last_name}</p>
                             <p className="text-xs text-ink-500">{b.user?.email}</p>
                           </div>
                         </div>
                       </Td>
                       <Td><span className="text-xs text-ink-300">{b.package?.title}</span></Td>
                       <Td><span className="font-mono text-sm text-ink-200">{formatCurrency(b.package?.price || 0)}</span></Td>
                       <Td><span className="font-mono text-sm font-semibold text-emerald-400">{formatCurrency(b.total_paid || 0)}</span></Td>
                       <Td>
                         <span className={`font-mono text-sm font-semibold ${balance > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                           {balance > 0 ? formatCurrency(balance) : '—'}
                         </span>
                       </Td>
                       <Td><span className={badge.className}>{badge.label}</span></Td>
                       <Td>
                         {canPay && (
                           <Button variant="primary" size="sm" icon={CreditCard} onClick={() => openPay(b)}>
                             Pay
                           </Button>
                         )}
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

      {/* Payment Modal */}
      <Modal isOpen={!!payModal} onClose={() => setPayModal(null)} title="Record Payment" size="sm">
        {payModal && (
          <div className="space-y-4">
            {/* Summary */}
            <div className="bg-surface-700 rounded-lg p-4 space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="text-ink-400">Member</span>
                <span className="text-ink-100 font-medium">{payModal.user?.first_name} {payModal.user?.last_name}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-ink-400">Package</span>
                <span className="text-ink-200">{payModal.package?.title}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-ink-400">Total Price</span>
                <span className="font-mono font-semibold text-amber-400">{formatCurrency(payModal.package?.price || 0)}</span>
              </div>
              <div className="flex justify-between text-sm border-t border-surface-600 pt-1.5">
                <span className="text-ink-400">Balance Due</span>
                <span className="font-mono font-semibold text-rose-400">
                  {formatCurrency((payModal.package?.price || 0) - (payModal.total_paid || 0))}
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit(onPay)} className="space-y-4">
              <Select label="Payment Type *" error={errors.payment_type?.message} {...register('payment_type')}>
                <option value="Full Payment">Full Payment</option>
                <option value="Partial Payment">Partial Payment</option>
              </Select>

              {paymentType === 'Partial Payment' && (
                <Input
                  label="Amount (₹) *"
                  type="number"
                  step="0.01"
                  error={errors.amount?.message}
                  {...register('amount')}
                  placeholder="Enter amount"
                />
              )}

              <div className="flex gap-3 justify-end pt-1">
                <Button type="button" variant="secondary" onClick={() => setPayModal(null)}>Cancel</Button>
                <Button type="submit" loading={paying} icon={CreditCard}>Confirm Payment</Button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  )
}
