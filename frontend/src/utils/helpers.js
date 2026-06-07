import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, parseISO } from 'date-fns'

// ── Tailwind class merger ─────────────────────────────────────────────────────
export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

// ── Currency formatter ────────────────────────────────────────────────────────
export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

// ── Date formatters ───────────────────────────────────────────────────────────
export function formatDate(dateStr) {
  if (!dateStr) return '—'
  try {
    return format(parseISO(dateStr), 'dd MMM yyyy')
  } catch {
    return dateStr
  }
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—'
  try {
    return format(parseISO(dateStr), 'dd MMM yyyy, HH:mm')
  } catch {
    return dateStr
  }
}

export function toInputDate(date = new Date()) {
  return format(date, 'yyyy-MM-dd')
}

// ── API error extractor ───────────────────────────────────────────────────────
export function extractError(err) {
  if (err?.response?.data?.detail) return err.response.data.detail
  if (err?.response?.data?.message) return err.response.data.message
  if (err?.message) return err.message
  return 'An unexpected error occurred'
}

// ── Payment status helpers ────────────────────────────────────────────────────
export function getPaymentBadge(status) {
  if (!status) return { label: 'New', className: 'badge-new' }
  if (status === 'Partial Payment') return { label: 'Partial', className: 'badge-partial' }
  if (status === 'Full Payment') return { label: 'Paid', className: 'badge-full' }
  return { label: status, className: 'badge-new' }
}

// ── Initials from name ────────────────────────────────────────────────────────
export function getInitials(firstName, lastName) {
  return `${firstName?.[0] ?? ''}${lastName?.[0] ?? ''}`.toUpperCase() || '??'
}

// ── Truncate text ─────────────────────────────────────────────────────────────
export function truncate(str, len = 40) {
  if (!str) return ''
  return str.length > len ? str.slice(0, len) + '…' : str
}
