import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Dumbbell, Loader2, CheckCircle } from 'lucide-react'
import { usersAPI } from '@/api/endpoints'
import { extractError } from '@/utils/helpers'

const schema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().optional(),
  email: z.string().email('Enter a valid email'),
  mobile: z.string().regex(/^\d{10}$/, '10-digit mobile required').optional().or(z.literal('')),
  city: z.string().optional(),
  state: z.string().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirm_password: z.string(),
}).refine(d => d.password === d.confirm_password, {
  message: 'Passwords do not match',
  path: ['confirm_password'],
})

export default function MemberRegisterPage() {
  const [showPass, setShowPass] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState(false)
  const navigate = useNavigate()

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data) => {
    setServerError('')
    try {
      await usersAPI.register({
        ...data,
        mobile: data.mobile || undefined,
      })
      setSuccess(true)
      setTimeout(() => navigate('/member/login'), 2000)
    } catch (err) {
      setServerError(extractError(err))
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-surface-900 flex items-center justify-center p-4">
        <div className="text-center animate-slide-up">
          <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-emerald-400" />
          </div>
          <h2 className="font-display font-bold text-xl text-ink-100 mb-2">Registration Successful!</h2>
          <p className="text-sm text-ink-400">Redirecting you to login…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface-900 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-80 h-80 bg-emerald-500/3 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />
        <div className="absolute inset-0 opacity-[0.025]" style={{
          backgroundImage: 'linear-gradient(#34d399 1px, transparent 1px), linear-gradient(90deg, #34d399 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }} />
      </div>

      <div className="w-full max-w-lg relative animate-slide-up">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center shadow-[0_0_20px_rgba(52,211,153,0.3)]">
            <Dumbbell className="w-5 h-5 text-surface-900" />
          </div>
          <span className="font-display font-bold text-2xl text-ink-100">IronCore</span>
        </div>

        <div className="card p-8">
          <div className="mb-6">
            <h1 className="font-display font-bold text-xl text-ink-100 mb-1">Create Account</h1>
            <p className="text-sm text-ink-400">Join IronCore and start your fitness journey</p>
          </div>

          {serverError && (
            <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg px-4 py-3 mb-5">
              <p className="text-sm text-rose-300">{serverError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Name row */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-ink-300 uppercase tracking-wider">First Name *</label>
                <input {...register('first_name')} placeholder="John"
                  className={`input-base ${errors.first_name ? 'border-rose-500/60' : ''}`} />
                {errors.first_name && <p className="text-xs text-rose-400">{errors.first_name.message}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-ink-300 uppercase tracking-wider">Last Name</label>
                <input {...register('last_name')} placeholder="Doe" className="input-base" />
              </div>
            </div>

            {/* Email */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-ink-300 uppercase tracking-wider">Email Address *</label>
              <input {...register('email')} type="email" placeholder="you@example.com"
                className={`input-base ${errors.email ? 'border-rose-500/60' : ''}`} />
              {errors.email && <p className="text-xs text-rose-400">{errors.email.message}</p>}
            </div>

            {/* Mobile + City row */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-ink-300 uppercase tracking-wider">Mobile</label>
                <input {...register('mobile')} placeholder="10-digit number"
                  className={`input-base ${errors.mobile ? 'border-rose-500/60' : ''}`} />
                {errors.mobile && <p className="text-xs text-rose-400">{errors.mobile.message}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-ink-300 uppercase tracking-wider">City</label>
                <input {...register('city')} placeholder="Mumbai" className="input-base" />
              </div>
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-ink-300 uppercase tracking-wider">Password *</label>
              <div className="relative">
                <input {...register('password')} type={showPass ? 'text' : 'password'}
                  placeholder="Min 6 characters"
                  className={`input-base pr-10 ${errors.password ? 'border-rose-500/60' : ''}`} />
                <button type="button" onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-200 transition-colors">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-rose-400">{errors.password.message}</p>}
            </div>

            {/* Confirm Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-ink-300 uppercase tracking-wider">Confirm Password *</label>
              <div className="relative">
                <input {...register('confirm_password')} type={showConfirm ? 'text' : 'password'}
                  placeholder="Re-enter password"
                  className={`input-base pr-10 ${errors.confirm_password ? 'border-rose-500/60' : ''}`} />
                <button type="button" onClick={() => setShowConfirm(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-200 transition-colors">
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.confirm_password && <p className="text-xs text-rose-400">{errors.confirm_password.message}</p>}
            </div>

            <button type="submit" disabled={isSubmitting}
              className="w-full mt-2 flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-surface-900 font-semibold text-sm py-2.5 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed">
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-surface-600 text-center">
            <p className="text-xs text-ink-400">
              Already have an account?{' '}
              <Link to="/member/login" className="text-emerald-400 hover:text-emerald-300 font-medium transition-colors">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
