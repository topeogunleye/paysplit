import type { ReactNode } from 'react'
import { AlertTriangle, Inbox, Loader2, RefreshCw, WifiOff } from 'lucide-react'
import { isApiError, errorMessage } from '@/api/client'
import { cn } from '@/lib/cn'
import { Button } from './Button'

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-ink-200/70', className)} aria-hidden />
}

/** Announces loading to assistive tech while showing a skeleton visually. */
export function LoadingBlock({ label = 'Loading', rows = 3, className }: { label?: string; rows?: number; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn('space-y-3 p-5', className)}>
      <span className="sr-only">{label}…</span>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={cn('h-12', i === rows - 1 && 'w-2/3')} />
      ))}
    </div>
  )
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-sm text-ink-500">
      <Loader2 className="size-4 animate-spin" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  )
}

export function EmptyState({ icon, title, description, action, className }: {
  icon?: ReactNode; title: string; description?: ReactNode; action?: ReactNode; className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-12 text-center', className)}>
      <div className="mb-3 grid size-12 place-items-center rounded-full bg-brand-50 text-brand-700" aria-hidden>
        {icon ?? <Inbox className="size-6" />}
      </div>
      <h3 className="text-base font-semibold text-ink-900">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-ink-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, onRetry, title, className, compact }: {
  error: unknown; onRetry?: () => void; title?: string; className?: string; compact?: boolean
}) {
  const offline = isApiError(error) && error.isNetwork
  const Icon = offline ? WifiOff : AlertTriangle
  return (
    <div role="alert" className={cn('flex flex-col items-center px-6 text-center', compact ? 'py-6' : 'py-12', className)}>
      <div className="mb-3 grid size-12 place-items-center rounded-full bg-danger-50 text-danger-700" aria-hidden>
        <Icon className="size-6" />
      </div>
      <h3 className="text-base font-semibold text-ink-900">{title ?? (offline ? "You're offline" : "We couldn't load this")}</h3>
      <p className="mt-1 max-w-sm text-sm text-ink-500">{errorMessage(error)}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          <RefreshCw className="size-4" aria-hidden /> Try again
        </Button>
      )}
    </div>
  )
}

/** Inline alert banner. */
export function Alert({ tone = 'info', title, children, action, className }: {
  tone?: 'info' | 'warn' | 'danger' | 'success'; title?: ReactNode; children?: ReactNode; action?: ReactNode; className?: string
}) {
  const tones = {
    info: 'bg-info-50 text-info-700 border-info-700/20',
    warn: 'bg-warn-50 text-warn-700 border-warn-700/20',
    danger: 'bg-danger-50 text-danger-700 border-danger-700/20',
    success: 'bg-brand-50 text-brand-700 border-brand-700/20',
  }
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={cn('flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm', tones[tone], className)}>
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && 'mt-0.5', 'text-ink-700')}>{children}</div>}
      </div>
      {action}
    </div>
  )
}
