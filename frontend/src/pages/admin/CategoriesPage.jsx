import { useState, useCallback } from 'react'
import { categoriesAPI } from '@/api/endpoints'
import { useApi, useMutation } from '@/hooks/useApi'
import { PageHeader, EmptyState, ErrorState, TableSkeleton, AlertBanner } from '@/components/ui/index'
import { Table, Thead, Th, Tbody, Tr, Td } from '@/components/ui/Table'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { formatDate } from '@/utils/helpers'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Trash2 } from 'lucide-react'

const schema = z.object({ name: z.string().min(1, 'Category name is required').max(100) })

export default function CategoriesPage() {
  const [modal, setModal] = useState(null) // null | 'add' | 'edit' | 'delete'
  const [selected, setSelected] = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })

  const fetchCats = useCallback(() => categoriesAPI.list({ page_size: 200 }), [])
  const { data, loading, error, execute: refetch } = useApi(fetchCats)

  const { mutate: createCat, loading: creating } = useMutation((d) => categoriesAPI.create(d))
  const { mutate: updateCat, loading: updating } = useMutation((id, d) => categoriesAPI.update(id, d))
  const { mutate: deleteCat, loading: deleting } = useMutation((id) => categoriesAPI.delete(id))

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
  })

  const openAdd = () => { reset(); setModal('add') }
  const openEdit = (cat) => { setSelected(cat); setValue('name', cat.name); setModal('edit') }
  const openDelete = (cat) => { setSelected(cat); setModal('delete') }
  const closeModal = () => { setModal(null); setSelected(null); reset() }

  const flash = (type, text) => { setMsg({ type, text }); setTimeout(() => setMsg({ type: '', text: '' }), 3000) }

  const onAdd = async (d) => {
    try { await createCat(d); flash('success', 'Category created'); closeModal(); refetch() }
    catch (e) { flash('error', e?.response?.data?.detail || 'Failed to create') }
  }
  const onEdit = async (d) => {
    try { await updateCat(selected.id, d); flash('success', 'Category updated'); closeModal(); refetch() }
    catch (e) { flash('error', e?.response?.data?.detail || 'Failed to update') }
  }
  const onDelete = async () => {
    try { await deleteCat(selected.id); flash('success', 'Category deleted'); closeModal(); refetch() }
    catch (e) { flash('error', e?.response?.data?.detail || 'Failed to delete') }
  }

  const categories = data?.data || []

  return (
    <div className="space-y-5 animate-slide-up">
      <PageHeader
        title="Categories"
        subtitle="Organise your gym services into categories"
        action={<Button icon={Plus} onClick={openAdd}>Add Category</Button>}
      />

      <AlertBanner type={msg.type || 'info'} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      <div className="card overflow-hidden">
        {loading ? <TableSkeleton rows={6} cols={3} /> :
         error ? <ErrorState message={error} onRetry={refetch} /> :
         categories.length === 0 ? (
           <EmptyState title="No categories yet" description="Create your first category" action={<Button size="sm" icon={Plus} onClick={openAdd}>Add Category</Button>} />
         ) : (
           <Table>
             <Thead>
               <tr>
                 <Th>#</Th>
                 <Th>Name</Th>
                 <Th>Created</Th>
                 <Th className="text-right">Actions</Th>
               </tr>
             </Thead>
             <Tbody>
               {categories.map((cat, i) => (
                 <Tr key={cat.id}>
                   <Td><span className="font-mono text-xs text-ink-500">{i + 1}</span></Td>
                   <Td>
                     <span className="inline-flex items-center gap-2">
                       <span className="w-2 h-2 rounded-full bg-amber-500" />
                       <span className="font-medium text-ink-100">{cat.name}</span>
                     </span>
                   </Td>
                   <Td><span className="font-mono text-xs text-ink-400">{formatDate(cat.created_at)}</span></Td>
                   <Td>
                     <div className="flex items-center gap-1 justify-end">
                       <Button variant="ghost" size="sm" icon={Pencil} onClick={() => openEdit(cat)}>Edit</Button>
                       <Button variant="danger" size="sm" icon={Trash2} onClick={() => openDelete(cat)}>Delete</Button>
                     </div>
                   </Td>
                 </Tr>
               ))}
             </Tbody>
           </Table>
         )}
      </div>

      {/* Add Modal */}
      <Modal isOpen={modal === 'add'} onClose={closeModal} title="Add Category">
        <form onSubmit={handleSubmit(onAdd)} className="space-y-4">
          <Input label="Category Name *" error={errors.name?.message} {...register('name')} placeholder="e.g. Yoga, Strength Training" autoFocus />
          <div className="flex gap-3 justify-end pt-1">
            <Button type="button" variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button type="submit" loading={creating}>Create</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={modal === 'edit'} onClose={closeModal} title="Edit Category">
        <form onSubmit={handleSubmit(onEdit)} className="space-y-4">
          <Input label="Category Name *" error={errors.name?.message} {...register('name')} autoFocus />
          <div className="flex gap-3 justify-end pt-1">
            <Button type="button" variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button type="submit" loading={updating}>Save Changes</Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={modal === 'delete'} onClose={closeModal} title="Delete Category" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-ink-300">
            Are you sure you want to delete <span className="text-ink-100 font-medium">"{selected?.name}"</span>?
            This cannot be undone.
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
