import { AlertTriangle, RotateCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn.ts'
import { errorMessage } from '../../lib/errors.ts'

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cn('animate-spin', className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden="true" />
}

export function PageLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-forest-600" role="status">
      <Spinner className="size-7" />
      <span className="sr-only">{label}</span>
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon?: ReactNode
  title: string
  body?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center rounded-card border border-dashed border-sage-300 bg-white/60 px-6 py-12 text-center', className)}>
      {icon && <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-sage-100 text-forest-600">{icon}</div>}
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      {body && <p className="mt-1.5 max-w-sm text-sm text-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center rounded-card border border-coral-100 bg-coral-50 px-6 py-10 text-center', className)} role="alert">
      <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-white text-coral-600">
        <AlertTriangle className="size-6" />
      </div>
      <p className="font-semibold text-ink">{errorMessage(error)}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-forest-700 hover:underline">
          <RotateCw className="size-4" /> Try again
        </button>
      )}
    </div>
  )
}

export function InlineError({ children }: { children?: ReactNode }) {
  if (!children) return null
  return (
    <p className="flex items-start gap-2 rounded-xl bg-coral-50 px-3.5 py-2.5 text-sm text-coral-700" role="alert">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  )
}
