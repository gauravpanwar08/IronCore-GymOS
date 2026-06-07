import { useState } from 'react'
import { memberAPI } from '@/api/endpoints'
import { useApi, useMutation } from '@/hooks/useApi'
import { PageHeader, ErrorState, AlertBanner } from '@/components/ui/index'
import { Input } from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import { formatDate, getInitials } from '@/utils/helpers'
import useAuthStore from '@/context/authStore'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { User, Lock, Save, Eye, EyeOff } from 'lucide-react'

const profileSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name:  z.string().optional(),
  mobile:     z.string().regex(/^\d{10}$/, '10-digit mobile required').optional().or(z.literal('')),
  city:       z.string().optional(),
  state:      z.string().optional(),
  address:    z.string().optional(),
})

const passwordSchema = z.object({
  current_password:     z.string().min(1, 'Current password is required'),
  new_password:         z.string().min(6, 'Min 6 characters'),
  confirm_new_password: z.string(),
}).refine(d => d.new_password === d.confirm_new_password, {
  message: 'New passwords do not match',
  path: ['confirm_new_password'],
})

export default function MemberProfilePage() {
  const [activeTab, setActiveTab]   = useState('profile')
  const [msg, setMsg]               = useState({ type: '', text: '' })
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew]         = useState(false)
  const setUser = useAuthStore((s) => s.setUser)

  const { data: profile, loading, error, execute: refetch } = useApi(
    () => memberAPI.getProfile().then((r) => r.data.data)
  )

  const { mutate: updateProfile, loading: saving } = useMutation((d) => memberAPI.updateProfile(d))
  const { mutate: changePassword, loading: changingPw } = useMutation((d) => memberAPI.changePassword(d))

  const profileForm = useForm({
    resolver: zodResolver(profileSchema),
    values: profile ? {
      first_name: profile.first_name || '',
      last_name:  profile.last_name  || '',
      mobile:     profile.mobile     || '',
      city:       profile.city       || '',
      state:      profile.state      || '',
      address:    profile.address    || '',
    } : {},
  })

  const passwordForm = useForm({ resolver: zodResolver(passwordSchema) })

  const flash = (type, text) => {
    setMsg({ type, text })
    setTimeout(() => setMsg({ type: '', text: '' }), 4000)
  }

  const onProfileSubmit = async (data) => {
    try {
      const res = await updateProfile({
        ...data,
        mobile: data.mobile || undefined,
      })
      setUser(res.data ?? res)
      flash('success', 'Profile updated successfully')
      refetch()
    } catch (e) {
      flash('error', e?.response?.data?.detail || 'Update failed')
    }
  }

  const onPasswordSubmit = async (data) => {
    try {
      await changePassword(data)
      flash('success', 'Password changed successfully')
      passwordForm.reset()
    } catch (e) {
      flash('error', e?.response?.data?.detail || 'Password change failed')
    }
  }

  if (loading) return (
    <div className="space-y-6">
      <PageHeader title="My Profile" />
      <div className="card p-6 space-y-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="skeleton h-10 rounded-lg" />
        ))}
      </div>
    </div>
  )

  if (error) return (
    <div className="space-y-6">
      <PageHeader title="My Profile" />
      <div className="card"><ErrorState message={error} onRetry={refetch} /></div>
    </div>
  )

  const initials = getInitials(profile?.first_name, profile?.last_name)
  const displayName = `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim()

  return (
    <div className="space-y-6 animate-slide-up max-w-2xl">
      <PageHeader title="My Profile" subtitle="Manage your account information" />

      <AlertBanner
        type={msg.type || 'info'}
        message={msg.text}
        onClose={() => setMsg({ type: '', text: '' })}
      />

      {/* Avatar card */}
      <div className="card p-5 flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
          <span className="font-display font-bold text-2xl text-emerald-400">{initials}</span>
        </div>
        <div>
          <h2 className="font-display font-bold text-lg text-ink-100">{displayName}</h2>
          <p className="text-sm text-ink-400">{profile?.email}</p>
          <p className="text-xs text-ink-500 font-mono mt-0.5">
            Member since {formatDate(profile?.created_at)}
          </p>
        </div>
        <div className="ml-auto shrink-0">
          <span className="badge-full">Active Member</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-surface-800 border border-surface-600 rounded-lg p-1 w-fit">
        {[
          { key: 'profile', label: 'Profile Info', icon: User },
          { key: 'password', label: 'Change Password', icon: Lock },
        ].map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
              activeTab === key
                ? 'bg-emerald-500 text-surface-900'
                : 'text-ink-400 hover:text-ink-200'
            }`}>
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Profile form */}
      {activeTab === 'profile' && (
        <div className="card p-6">
          <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="First Name *"
                error={profileForm.formState.errors.first_name?.message}
                {...profileForm.register('first_name')}
              />
              <Input
                label="Last Name"
                {...profileForm.register('last_name')}
              />
            </div>
            <Input
              label="Email"
              value={profile?.email || ''}
              disabled
              hint="Email cannot be changed. Contact support if needed."
              className="opacity-60 cursor-not-allowed"
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Mobile"
                error={profileForm.formState.errors.mobile?.message}
                {...profileForm.register('mobile')}
                placeholder="10-digit number"
              />
              <Input
                label="City"
                {...profileForm.register('city')}
                placeholder="Mumbai"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="State"
                {...profileForm.register('state')}
                placeholder="Maharashtra"
              />
              <Input
                label="Address"
                {...profileForm.register('address')}
                placeholder="Street address"
              />
            </div>
            <div className="flex justify-end pt-2">
              <Button type="submit" loading={saving} icon={Save}>
                Save Changes
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Password form */}
      {activeTab === 'password' && (
        <div className="card p-6">
          <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-ink-300 uppercase tracking-wider">
                Current Password *
              </label>
              <div className="relative">
                <input
                  {...passwordForm.register('current_password')}
                  type={showCurrent ? 'text' : 'password'}
                  placeholder="Your current password"
                  className={`input-base pr-10 ${passwordForm.formState.errors.current_password ? 'border-rose-500/60' : ''}`}
                />
                <button type="button" onClick={() => setShowCurrent(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-200">
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {passwordForm.formState.errors.current_password && (
                <p className="text-xs text-rose-400">{passwordForm.formState.errors.current_password.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-ink-300 uppercase tracking-wider">
                New Password *
              </label>
              <div className="relative">
                <input
                  {...passwordForm.register('new_password')}
                  type={showNew ? 'text' : 'password'}
                  placeholder="Min 6 characters"
                  className={`input-base pr-10 ${passwordForm.formState.errors.new_password ? 'border-rose-500/60' : ''}`}
                />
                <button type="button" onClick={() => setShowNew(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-200">
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {passwordForm.formState.errors.new_password && (
                <p className="text-xs text-rose-400">{passwordForm.formState.errors.new_password.message}</p>
              )}
            </div>

            <Input
              label="Confirm New Password *"
              type="password"
              error={passwordForm.formState.errors.confirm_new_password?.message}
              {...passwordForm.register('confirm_new_password')}
              placeholder="Re-enter new password"
            />

            <div className="flex justify-end pt-2">
              <Button type="submit" loading={changingPw} icon={Lock}>
                Change Password
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
