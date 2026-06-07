import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Dumbbell, Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import useAuthStore from '@/context/authStore'
import { extractError } from '@/utils/helpers'

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
})

export default function LoginPage() {
  const [showPass, setShowPass] = useState(false)
  const [serverError, setServerError] = useState('')
  const loginAdmin = useAuthStore((s) => s.loginAdmin)
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) })

  const onSubmit = async ({ email, password }) => {
    setServerError('')
    try {
      await loginAdmin(email, password)
      navigate('/admin/dashboard', { replace: true })
    } catch (err) {
      setServerError(extractError(err))
    }
  }

  return (
    <div className="min-h-screen bg-surface-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-amber-500/3 rounded-full blur-3xl -translate-x-1/2 translate-y-1/2" />
        {/* Grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: 'linear-gradient(#fbbf24 1px, transparent 1px), linear-gradient(90deg, #fbbf24 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      <div className="w-full max-w-sm relative animate-slide-up">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center shadow-glow-amber">
            <Dumbbell className="w-5 h-5 text-surface-900" />
          </div>
          <span className="font-display font-bold text-2xl text-ink-100">IronCore</span>
        </div>

        {/* Card */}
        <div className="card p-8">
          <div className="mb-6">
            <h1 className="font-display font-bold text-xl text-ink-100 mb-1">Admin Portal</h1>
            <p className="text-sm text-ink-400">Sign in to manage your gym</p>
          </div>

          {serverError && (
            <div className="flex items-start gap-2 bg-rose-500/10 border border-rose-500/30 rounded-lg px-4 py-3 mb-5">
              <p className="text-sm text-rose-300">{serverError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-ink-300 uppercase tracking-wider">
                Email Address
              </label>
              <input
                {...register('email')}
                type="email"
                autoComplete="email"
                placeholder="admin@gym.com"
                className={`input-base ${errors.email ? 'border-rose-500/60' : ''}`}
              />
              {errors.email && <p className="text-xs text-rose-400">{errors.email.message}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-ink-300 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className={`input-base pr-10 ${errors.password ? 'border-rose-500/60' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-200 transition-colors"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-rose-400">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-surface-900 font-semibold text-sm py-2.5 rounded-lg transition-all shadow-glow-sm hover:shadow-glow-amber disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-ink-500 mt-6">
          IronCore Gym Management System v2.0
        </p>
        <p className="text-center text-xs text-ink-500">
          Member?{' '}
          <Link to="/member/login" className="text-emerald-400/70 hover:text-emerald-400 transition-colors">
            Member portal →
          </Link>
        </p>
      </div>
    </div>
  )
}
