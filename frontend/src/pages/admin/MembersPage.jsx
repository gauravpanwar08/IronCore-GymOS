import { useState, useCallback } from 'react'
import { usersAPI } from '@/api/endpoints'
import { useApi, useMutation } from '@/hooks/useApi'
import { PageHeader, EmptyState, ErrorState, TableSkeleton, AlertBanner } from '@/components/ui/index'
import { Table, Thead, Th, Tbody, Tr, Td } from '@/components/ui/Table'
import Pagination from '@/components/ui/Pagination'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import { Input, Select } from '@/components/ui/Input'
import { formatDate, getInitials, cn } from '@/utils/helpers'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Search, UserPlus, ToggleLeft, ToggleRight,
  Pencil, Trash2, KeyRound, Eye, BookOpen
} from 'lucide-react'

const PAGE_SIZE = 20

const createSchema = z.object({
  first_name: z.string().min(1, 'Required'),
  last_name:  z.string().optional(),
  email:      z.string().email('Valid email required'),
  mobile:     z.string().regex(/^\d{10}$/, '10-digit mobile').optional().or(z.literal('')),
  city:       z.string().optional(),
  state:      z.string().optional(),
  address:    z.string().optional(),
  password:   z.string().min(6, 'Min 6 characters'),
})

const editSchema = z.object({
  first_name: z.string().min(1, 'Required'),
  last_name:  z.string().optional(),
  mobile:     z.string().regex(/^\d{10}$/, '10-digit mobile').optional().or(z.literal('')),
  city:       z.string().optional(),
  state:      z.string().optional(),
  address:    z.string().optional(),
  is_active:  z.boolean().optional(),
})

const resetPwSchema = z.object({
  new_password: z.string().min(6, 'Min 6 characters'),
})

export default function MembersPage() {
  const [page, setPage]         = useState(1)
  const [search, setSearch]     = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [modal, setModal]       = useState(null) // 'add'|'edit'|'delete'|'reset'|'detail'
  const [selected, setSelected] = useState(null)
  const [msg, setMsg]           = useState({ type: '', text: '' })

  const fetchMembers = useCallback(
    () => usersAPI.list({ page, page_size: PAGE_SIZE, search: search || undefined }),
    [page, search]
  )
  const { data, loading, error, execute: refetch } = useApi(fetchMembers, { deps: [page, search] })

  // Detail fetch
  const fetchDetail = useCallback(
    () => selected?.id ? usersAPI.getById(selected.id).then(r => r.data.data) : Promise.resolve(null),
    [selected?.id]
  )
  const { data: memberDetail, loading: detailLoading } = useApi(fetchDetail, {
    deps: [selected?.id],
    immediate: modal === 'detail' && !!selected?.id,
  })

  const { mutate: createMember,  loading: creating  } = useMutation((d) => usersAPI.create(d))
  const { mutate: updateMember,  loading: updating  } = useMutation((id, d) => usersAPI.update(id, d))
  const { mutate: deleteMember,  loading: deleting  } = useMutation((id) => usersAPI.delete(id))
  const { mutate: toggleStatus,  loading: toggling  } = useMutation((id) => usersAPI.toggleStatus(id))
  const { mutate: resetPassword, loading: resetting } = useMutation((id, d) => usersAPI.resetPassword(id, d))

  const createForm = useForm({ resolver: zodResolver(createSchema) })
  const editForm   = useForm({ resolver: zodResolver(editSchema) })
  const resetForm  = useForm({ resolver: zodResolver(resetPwSchema) })

  const flash = (type, text) => { setMsg({ type, text }); setTimeout(() => setMsg({ type: '', text: '' }), 4000) }
  const closeModal = () => { setModal(null); setSelected(null); createForm.reset(); editForm.reset(); resetForm.reset() }

  const openEdit = (m) => {
    setSelected(m)
    editForm.reset({
      first_name: m.first_name || '',
      last_name:  m.last_name  || '',
      mobile:     m.mobile     || '',
      city:       m.city       || '',
      state:      m.state      || '',
      address:    m.address    || '',
      is_active:  m.is_active,
    })
    setModal('edit')
  }

  const handleSearch = (e) => { e.preventDefault(); setSearch(searchInput); setPage(1) }

  const handleToggle = async (id) => {
    try { await toggleStatus(id); refetch() }
    catch { flash('error', 'Failed to update status') }
  }

  const onAdd = async (d) => {
    try {
      await createMember({ ...d, mobile: d.mobile || undefined })
      flash('success', 'Member created successfully')
      closeModal(); refetch()
    } catch (e) { flash('error', e?.response?.data?.detail || 'Failed to create member') }
  }

  const onEdit = async (d) => {
    try {
      await updateMember(selected.id, { ...d, mobile: d.mobile || undefined })
      flash('success', 'Member updated')
      closeModal(); refetch()
    } catch (e) { flash('error', e?.response?.data?.detail || 'Update failed') }
  }

  const onDelete = async () => {
    try {
      await deleteMember(selected.id)
      flash('success', 'Member deleted')
      closeModal(); refetch()
    } catch (e) { flash('error', e?.response?.data?.detail || 'Delete failed') }
  }

  const onResetPw = async (d) => {
    try {
      await resetPassword(selected.id, d)
      flash('success', `Password reset for ${selected.first_name}`)
      closeModal()
    } catch (e) { flash('error', e?.response?.data?.detail || 'Reset failed') }
  }

  const members = data?.data || []
  const total   = data?.total || 0

  return (
    <div className="space-y-5 animate-slide-up">
      <PageHeader
        title="Members"
        subtitle={total > 0 ? `${total} registered members` : 'Manage gym members'}
        action={<Button icon={UserPlus} onClick={() => setModal('add')}>Add Member</Button>}
      />

      <AlertBanner type={msg.type || 'info'} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-2 max-w-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-400" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, email, mobile…"
            className="input-base pl-9 py-2 text-xs"
          />
        </div>
        <Button type="submit" variant="secondary" size="sm">Search</Button>
        {search && (
          <Button variant="ghost" size="sm"
            onClick={() => { setSearch(''); setSearchInput(''); setPage(1) }}>Clear</Button>
        )}
      </form>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <TableSkeleton rows={8} cols={7} />
        ) : error ? (
          <ErrorState message={error} onRetry={refetch} />
        ) : members.length === 0 ? (
          <EmptyState
            title="No members found"
            description={search ? 'Try a different search term' : 'Add your first member'}
            action={!search && <Button icon={UserPlus} size="sm" onClick={() => setModal('add')}>Add Member</Button>}
          />
        ) : (
          <>
            <Table>
              <Thead>
                <tr>
                  <Th>#</Th>
                  <Th>Member</Th>
                  <Th>Email</Th>
                  <Th>Mobile</Th>
                  <Th>Location</Th>
                  <Th>Joined</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </Thead>
              <Tbody>
                {members.map((m, idx) => (
                  <Tr key={m.id}>
                    <Td><span className="font-mono text-xs text-ink-500">{(page - 1) * PAGE_SIZE + idx + 1}</span></Td>
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-surface-600 border border-surface-500 flex items-center justify-center shrink-0">
                          <span className="text-xs font-mono font-semibold text-ink-300">
                            {getInitials(m.first_name, m.last_name)}
                          </span>
                        </div>
                        <span className="font-medium text-ink-100">
                          {m.first_name} {m.last_name || ''}
                        </span>
                      </div>
                    </Td>
                    <Td><span className="text-ink-300 text-xs">{m.email}</span></Td>
                    <Td><span className="font-mono text-xs text-ink-300">{m.mobile || '—'}</span></Td>
                    <Td>
                      <span className="text-ink-400 text-xs">
                        {[m.city, m.state].filter(Boolean).join(', ') || '—'}
                      </span>
                    </Td>
                    <Td><span className="font-mono text-xs text-ink-400">{formatDate(m.created_at)}</span></Td>
                    <Td>
                      <button
                        onClick={() => handleToggle(m.id)}
                        disabled={toggling}
                        className={cn(
                          'flex items-center gap-1.5 text-xs font-medium transition-colors',
                          m.is_active ? 'text-emerald-400 hover:text-emerald-300' : 'text-rose-400 hover:text-rose-300'
                        )}
                      >
                        {m.is_active ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                        {m.is_active ? 'Active' : 'Inactive'}
                      </button>
                    </Td>
                    <Td>
                      <div className="flex items-center gap-1 justify-end">
                        <Button variant="ghost" size="sm" icon={Eye}
                          onClick={() => { setSelected(m); setModal('detail') }} />
                        <Button variant="ghost" size="sm" icon={Pencil}
                          onClick={() => openEdit(m)} />
                        <Button variant="ghost" size="sm" icon={KeyRound}
                          onClick={() => { setSelected(m); setModal('reset') }} />
                        <Button variant="danger" size="sm" icon={Trash2}
                          onClick={() => { setSelected(m); setModal('delete') }} />
                      </div>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* ── Add Modal ─────────────────────────────────────────────────────────── */}
      <Modal isOpen={modal === 'add'} onClose={closeModal} title="Add New Member" size="lg">
        <form onSubmit={createForm.handleSubmit(onAdd)} className="grid grid-cols-2 gap-4">
          <Input label="First Name *" error={createForm.formState.errors.first_name?.message} {...createForm.register('first_name')} placeholder="John" />
          <Input label="Last Name"   {...createForm.register('last_name')} placeholder="Doe" />
          <Input label="Email *" type="email" error={createForm.formState.errors.email?.message} {...createForm.register('email')} containerClassName="col-span-2" />
          <Input label="Mobile"  error={createForm.formState.errors.mobile?.message} {...createForm.register('mobile')} placeholder="10-digit number" />
          <Input label="City"    {...createForm.register('city')}  placeholder="Mumbai" />
          <Input label="State"   {...createForm.register('state')} placeholder="Maharashtra" />
          <Input label="Address" {...createForm.register('address')} containerClassName="col-span-2" />
          <Input label="Password *" type="password" error={createForm.formState.errors.password?.message} {...createForm.register('password')} placeholder="Min 6 characters" containerClassName="col-span-2" />
          <div className="col-span-2 flex gap-3 justify-end pt-1">
            <Button type="button" variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button type="submit" loading={creating}>Create Member</Button>
          </div>
        </form>
      </Modal>

      {/* ── Edit Modal ─────────────────────────────────────────────────────────── */}
      <Modal isOpen={modal === 'edit'} onClose={closeModal} title={`Edit — ${selected?.first_name}`} size="lg">
        <form onSubmit={editForm.handleSubmit(onEdit)} className="grid grid-cols-2 gap-4">
          <Input label="First Name *" error={editForm.formState.errors.first_name?.message} {...editForm.register('first_name')} />
          <Input label="Last Name"    {...editForm.register('last_name')} />
          <Input label="Mobile"  error={editForm.formState.errors.mobile?.message} {...editForm.register('mobile')} />
          <Input label="City"    {...editForm.register('city')} />
          <Input label="State"   {...editForm.register('state')} />
          <Input label="Address" {...editForm.register('address')} containerClassName="col-span-2" />
          <div className="col-span-2 flex gap-3 justify-end pt-1">
            <Button type="button" variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button type="submit" loading={updating}>Save Changes</Button>
          </div>
        </form>
      </Modal>

      {/* ── Detail Modal ───────────────────────────────────────────────────────── */}
      <Modal isOpen={modal === 'detail'} onClose={closeModal} title="Member Detail" size="md">
        {detailLoading || !memberDetail ? (
          <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-5 rounded" />)}</div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-4 bg-surface-700 rounded-lg p-4">
              <div className="w-12 h-12 rounded-xl bg-surface-600 flex items-center justify-center">
                <span className="font-display font-bold text-lg text-ink-200">
                  {getInitials(memberDetail.first_name, memberDetail.last_name)}
                </span>
              </div>
              <div>
                <p className="font-semibold text-ink-100">{memberDetail.first_name} {memberDetail.last_name || ''}</p>
                <p className="text-sm text-ink-400">{memberDetail.email}</p>
              </div>
              <span className={`ml-auto ${memberDetail.is_active ? 'badge-full' : 'badge-inactive'}`}>
                {memberDetail.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Mobile',  value: memberDetail.mobile  || '—' },
                { label: 'City',    value: memberDetail.city    || '—' },
                { label: 'State',   value: memberDetail.state   || '—' },
                { label: 'Joined',  value: formatDate(memberDetail.created_at) },
              ].map(({ label, value }) => (
                <div key={label} className="bg-surface-700 rounded-lg px-3 py-2.5">
                  <p className="text-xs text-ink-500 mb-0.5">{label}</p>
                  <p className="text-sm text-ink-200 font-mono">{value}</p>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-surface-700 rounded-lg px-3 py-2.5 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-sky-400" />
                <div>
                  <p className="text-xs text-ink-500">Total Bookings</p>
                  <p className="font-mono font-semibold text-sky-400">{memberDetail.total_bookings}</p>
                </div>
              </div>
              <div className="bg-surface-700 rounded-lg px-3 py-2.5 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                <div>
                  <p className="text-xs text-ink-500">Active Plans</p>
                  <p className="font-mono font-semibold text-emerald-400">{memberDetail.active_bookings}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* ── Reset Password Modal ───────────────────────────────────────────────── */}
      <Modal isOpen={modal === 'reset'} onClose={closeModal} title={`Reset Password — ${selected?.first_name}`} size="sm">
        <form onSubmit={resetForm.handleSubmit(onResetPw)} className="space-y-4">
          <p className="text-sm text-ink-400">
            Set a new password for <span className="text-ink-100 font-medium">{selected?.email}</span>.
          </p>
          <Input
            label="New Password *"
            type="password"
            error={resetForm.formState.errors.new_password?.message}
            {...resetForm.register('new_password')}
            placeholder="Min 6 characters"
          />
          <div className="flex gap-3 justify-end pt-1">
            <Button type="button" variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button type="submit" loading={resetting} icon={KeyRound}>Reset Password</Button>
          </div>
        </form>
      </Modal>

      {/* ── Delete Confirm ─────────────────────────────────────────────────────── */}
      <Modal isOpen={modal === 'delete'} onClose={closeModal} title="Delete Member" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-ink-300">
            Permanently delete{' '}
            <span className="text-ink-100 font-medium">
              {selected?.first_name} {selected?.last_name || ''}
            </span>?
            All their bookings and payment records will also be deleted. This cannot be undone.
          </p>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button variant="danger" loading={deleting} onClick={onDelete} icon={Trash2}>
              Delete Permanently
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
