import { cn } from '@/utils/helpers'
import { Loader2 } from 'lucide-react'

const variants = {
  primary:   'bg-amber-500 hover:bg-amber-400 text-surface-900 font-semibold shadow-glow-sm hover:shadow-glow-amber',
  secondary: 'bg-surface-600 hover:bg-surface-500 text-ink-100 border border-surface-500',
  danger:    'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30',
  ghost:     'hover:bg-surface-700 text-ink-200',
  outline:   'border border-surface-500 hover:border-amber-500/50 hover:text-amber-400 text-ink-200',
}

const sizes = {
  sm:  'px-3 py-1.5 text-xs rounded-md',
  md:  'px-4 py-2 text-sm rounded-lg',
  lg:  'px-5 py-2.5 text-sm rounded-lg',
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  className,
  disabled,
  ...props
}) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 transition-all duration-150',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50',
        'disabled:opacity-40 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : Icon ? (
        <Icon className="w-3.5 h-3.5" />
      ) : null}
      {children}
    </button>
  )
}
