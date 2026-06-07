import { cn } from '@/utils/helpers'
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react'

// ── Skeleton ──────────────────────────────────────────────────────────────────
export function Skeleton({ className, ...props }) {
  return <div className={cn('skeleton', className)} {...props} />
}

export function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <div className="divide-y divide-surface-700">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 px-4 py-3">
          {Array.from({ length: cols }).map((_, j) => (
            <Skeleton key={j} className={cn('h-4 rounded', j === 0 ? 'w-8' : 'flex-1')} />
          ))}
        </div>
      ))}
    </div>
  )
}

export function CardSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card p-5 space-y-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
    </div>
  )
}

// ── Empty State ───────────────────────────────────────────────────────────────
export function EmptyState({ title = 'No data found', description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-12 h-12 rounded-full bg-surface-700 flex items-center justify-center mb-4">
        <Inbox className="w-5 h-5 text-ink-400" />
      </div>
      <h3 className="text-sm font-medium text-ink-200 mb-1">{title}</h3>
      {description && <p className="text-xs text-ink-400 max-w-xs">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

// ── Error State ───────────────────────────────────────────────────────────────
export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-12 h-12 rounded-full bg-rose-500/10 flex items-center justify-center mb-4">
        <AlertCircle className="w-5 h-5 text-rose-400" />
      </div>
      <h3 className="text-sm font-medium text-ink-200 mb-1">Something went wrong</h3>
      <p className="text-xs text-ink-400 max-w-xs mb-4">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 transition-colors"
        >
          <RefreshCw className="w-3 h-3" />
          Try again
        </button>
      )}
    </div>
  )
}

// ── Page Header ───────────────────────────────────────────────────────────────
export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="font-display font-bold text-xl text-ink-100">{title}</h1>
        {subtitle && <p className="text-sm text-ink-400 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}

// ── Stat Card ─────────────────────────────────────────────────────────────────
export function StatCard({ label, value, icon: Icon, accent = 'amber', delta }) {
  const accents = {
    amber:   'text-amber-400 bg-amber-500/10',
    emerald: 'text-emerald-400 bg-emerald-500/10',
    sky:     'text-sky-400 bg-sky-500/10',
    rose:    'text-rose-400 bg-rose-500/10',
  }
  return (
    <div className="card p-5 hover:shadow-card-hover transition-shadow duration-200">
      <div className="flex items-start justify-between mb-4">
        <p className="text-xs font-medium text-ink-400 uppercase tracking-wider">{label}</p>
        {Icon && (
          <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', accents[accent])}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <p className="font-mono text-3xl font-semibold text-ink-100 tabular-nums">{value}</p>
      {delta !== undefined && (
        <p className={cn('text-xs font-mono mt-1', delta >= 0 ? 'text-emerald-400' : 'text-rose-400')}>
          {delta >= 0 ? '▲' : '▼'} {Math.abs(delta)}%
        </p>
      )}
    </div>
  )
}

// ── Toast (simple) ────────────────────────────────────────────────────────────
export function AlertBanner({ type = 'error', message, onClose }) {
  const styles = {
    error:   'bg-rose-500/10 border-rose-500/30 text-rose-300',
    success: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300',
    info:    'bg-sky-500/10 border-sky-500/30 text-sky-300',
  }
  if (!message) return null
  return (
    <div className={cn('flex items-center gap-2 px-4 py-3 rounded-lg border text-sm mb-4', styles[type])}>
      <AlertCircle className="w-4 h-4 shrink-0" />
      <span className="flex-1">{message}</span>
      {onClose && (
        <button onClick={onClose} className="opacity-60 hover:opacity-100">×</button>
      )}
    </div>
  )
}
