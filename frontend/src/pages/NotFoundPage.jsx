import { Link } from 'react-router-dom'
import { Dumbbell } from 'lucide-react'

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-surface-900 flex items-center justify-center p-4">
      <div className="text-center animate-slide-up">
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
            <Dumbbell className="w-8 h-8 text-amber-400" />
          </div>
        </div>
        <p className="font-mono text-7xl font-bold text-gradient-amber mb-3">404</p>
        <h1 className="font-display font-bold text-xl text-ink-100 mb-2">Page not found</h1>
        <p className="text-sm text-ink-400 mb-8">The page you're looking for doesn't exist.</p>
        <Link
          to="/admin/dashboard"
          className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-surface-900 font-semibold text-sm px-5 py-2.5 rounded-lg transition-all shadow-glow-sm"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  )
}
