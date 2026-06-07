import { useState, useCallback } from 'react'
import { packagesAPI, categoriesAPI, packageTypesAPI } from '@/api/endpoints'
import { useApi, useMutation } from '@/hooks/useApi'
import { PageHeader, EmptyState, ErrorState, TableSkeleton, AlertBanner } from '@/components/ui/index'
import { Table, Thead, Th, Tbody, Tr, Td } from '@/components/ui/Table'
import Pagination from '@/components/ui/Pagination'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { formatCurrency, formatDate } from '@/utils/helpers'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Trash2, Package } from 'lucide-react'

const PAGE_SIZE = 20

const pkgSchema = z.object({
  title: z.string().min(1, 'Title required'),
  category_id: z.coerce.number().min(1, 'Select a category'),
  package_type_id: z.coerce.number().min(1, 'Select a package type'),
  duration: z.string().optional(),
  price: z.coerce.number().positive('Price must be positive'),
  description: z.string().optional(),
  photo_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
})

export default function PackagesPage() {
  const [page, setPage] = useState(1)
  const [filterCat, setFilterCat] = useState('')
  const [modal, setModal] = useState(null)
  const [selected, setSelected] = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })

  const fetchPkgs = useCallback(
    () => packagesAPI.list({ page, page_size: PAGE_SIZE, category_id: filterCat || undefined }),
    [page, filterCat]
  )
  const { data, loading, error, execute: refetch } = useApi(fetchPkgs, { deps: [page, filterCat] })
  const { data: cats } = useApi(() => categoriesAPI.list({ page_size: 200 }))
  const { data: pkgTypes } = useApi(() => packageTypesAPI.list({ page_size: 200 }))

  const { mutate: createPkg, loading: creating } = useMutation((d) => packagesAPI.create(d))
  const { mutate: updatePkg, loading: updating } = useMutation((id, d) => packagesAPI.update(id, d))
  const { mutate: deletePkg, loading: deleting } = useMutation((id) => packagesAPI.delete(id))

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm({
    resolver: zodResolver(pkgSchema),
  })

  const selectedCatId = watch('category_id')
  const filteredTypes = pkgTypes?.data?.filter(
    (t) => !selectedCatId || t.category_id === Number(selectedCatId)
  ) || []

  const flash = (type, text) => { setMsg({ type, text }); setTimeout(() => setMsg({ type: '', text: '' }), 3000) }

  const openAdd = () => { reset(); setModal('add') }
  const openEdit = (pkg) => {
    setSelected(pkg)
    Object.entries(pkg).forEach(([k, v]) => setValue(k, v))
    setModal('edit')
  }
  const openDelete = (pkg) => { setSelected(pkg); setModal('delete') }
  const closeModal = () => { setModal(null); setSelected(null); reset() }

  const onAdd = async (d) => {
    try { await createPkg(d); flash('success', 'Package created'); closeModal(); refetch() }
    catch (e) { flash('error', e?.response?.data?.detail || 'Failed') }
  }
  const onEdit = async (d) => {
    try { await updatePkg(selected.id, d); flash('success', 'Package updated'); closeModal(); refetch() }
    catch (e) { flash('error', e?.response?.data?.detail || 'Failed') }
  }
  const onDelete = async () => {
    try { await deletePkg(selected.id); flash('success', 'Package deleted'); closeModal(); refetch() }
    catch (e) { flash('error', e?.response?.data?.detail || 'Failed') }
  }

  const packages = data?.data || []
  const total = data?.total || 0
  const categories = cats?.data || []

  const PackageForm = ({ onSubmit, loading: submitting }) => (
    <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-4">
      <Input label="Package Title *" error={errors.title?.message} {...register('title')} placeholder="e.g. Premium Monthly" containerClassName="col-span-2" />

      <Select label="Category *" error={errors.category_id?.message} {...register('category_id')}>
        <option value="">Select category</option>
        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </Select>

      <Select label="Package Type *" error={errors.package_type_id?.message} {...register('package_type_id')}>
        <option value="">Select type</option>
        {filteredTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
      </Select>

      <Input label="Duration" {...register('duration')} placeholder="e.g. 1 Month, 3 Months" />
      <Input label="Price (₹) *" type="number" step="0.01" error={errors.price?.message} {...register('price')} placeholder="1500" />
      <Input label="Photo URL" error={errors.photo_url?.message} {...register('photo_url')} placeholder="https://..." containerClassName="col-span-2" />
      <Textarea label="Description" {...register('description')} placeholder="Package details…" containerClassName="col-span-2" />

      <div className="col-span-2 flex gap-3 justify-end pt-1">
        <Button type="button" variant="secondary" onClick={closeModal}>Cancel</Button>
        <Button type="submit" loading={submitting}>Save Package</Button>
      </div>
    </form>
  )

  return (
    <div className="space-y-5 animate-slide-up">
      <PageHeader
        title="Plans & Packages"
        subtitle="Manage gym membership packages"
        action={<Button icon={Plus} onClick={openAdd}>Add Package</Button>}
      />

      <AlertBanner type={msg.type || 'info'} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      {/* Filter */}
      <div className="flex items-center gap-3">
        <select
          value={filterCat}
          onChange={(e) => { setFilterCat(e.target.value); setPage(1) }}
          className="input-base w-auto text-xs py-2"
        >
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {filterCat && (
          <Button variant="ghost" size="sm" onClick={() => { setFilterCat(''); setPage(1) }}>Clear</Button>
        )}
      </div>

      <div className="card overflow-hidden">
        {loading ? <TableSkeleton rows={8} cols={6} /> :
         error ? <ErrorState message={error} onRetry={refetch} /> :
         packages.length === 0 ? (
           <EmptyState title="No packages yet" description="Create your first package" action={<Button size="sm" icon={Plus} onClick={openAdd}>Add Package</Button>} />
         ) : (
           <>
             <Table>
               <Thead>
                 <tr>
                   <Th>#</Th>
                   <Th>Title</Th>
                   <Th>Category</Th>
                   <Th>Type</Th>
                   <Th>Duration</Th>
                   <Th>Price</Th>
                   <Th>Status</Th>
                   <Th className="text-right">Actions</Th>
                 </tr>
               </Thead>
               <Tbody>
                 {packages.map((pkg, i) => (
                   <Tr key={pkg.id}>
                     <Td><span className="font-mono text-xs text-ink-500">{(page - 1) * PAGE_SIZE + i + 1}</span></Td>
                     <Td>
                       <div className="flex items-center gap-2">
                         <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                           <Package className="w-3 h-3 text-amber-400" />
                         </div>
                         <span className="font-medium text-ink-100">{pkg.title}</span>
                       </div>
                     </Td>
                     <Td><span className="text-xs text-ink-300">{pkg.category?.name}</span></Td>
                     <Td><span className="text-xs text-ink-300">{pkg.package_type?.name}</span></Td>
                     <Td><span className="text-xs font-mono text-ink-400">{pkg.duration || '—'}</span></Td>
                     <Td><span className="font-mono text-sm font-semibold text-amber-400">{formatCurrency(pkg.price)}</span></Td>
                     <Td>
                       <span className={pkg.is_active ? 'badge-full' : 'badge-inactive'}>
                         {pkg.is_active ? 'Active' : 'Inactive'}
                       </span>
                     </Td>
                     <Td>
                       <div className="flex items-center gap-1 justify-end">
                         <Button variant="ghost" size="sm" icon={Pencil} onClick={() => openEdit(pkg)}>Edit</Button>
                         <Button variant="danger" size="sm" icon={Trash2} onClick={() => openDelete(pkg)}>Delete</Button>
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

      <Modal isOpen={modal === 'add'} onClose={closeModal} title="Add Package" size="lg">
        <PackageForm onSubmit={onAdd} loading={creating} />
      </Modal>
      <Modal isOpen={modal === 'edit'} onClose={closeModal} title="Edit Package" size="lg">
        <PackageForm onSubmit={onEdit} loading={updating} />
      </Modal>
      <Modal isOpen={modal === 'delete'} onClose={closeModal} title="Delete Package" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-ink-300">
            Delete <span className="text-ink-100 font-medium">"{selected?.title}"</span>? This cannot be undone.
          </p>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button variant="danger" loading={deleting} onClick={onDelete}>Delete</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
