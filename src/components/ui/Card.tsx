import type { HTMLAttributes, ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { cn } from '@/lib/cn'

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-[var(--radius-card)] border border-ink-200 bg-white shadow-[var(--shadow-card)]', className)} {...props} />
}

export function CardHeader({ title, description, action, as: H = 'h2', id, className }: {
  title: ReactNode; description?: ReactNode; action?: ReactNode; as?: 'h2' | 'h3'; id?: string; className?: string
}) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3 px-5 pt-5', className)}>
      <div className="min-w-0">
        <H id={id} className="text-base font-semibold text-ink-900">{title}</H>
        {description && <p className="mt-0.5 text-sm text-ink-500">{description}</p>}
      </div>
      {action}
    </div>
  )
}

/** Pale-blue tinted summary KPI card matching Figma Dashboard & Admin Overview. */
export function KpiCard({
  label,
  value,
  sub,
  action,
  to,
  className,
}: {
  label: ReactNode
  value: ReactNode
  sub?: ReactNode
  action?: ReactNode
  to?: string
  className?: string
}) {
  const inner = (
    <div className={cn('bg-kpi-tint flex h-full flex-col justify-between rounded-2xl border border-[#ebf3fc] p-5 transition-shadow', to && 'hover:shadow-sm', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-ink-700">{label}</span>
        <ChevronRight className="size-4 shrink-0 text-ink-500" aria-hidden />
      </div>
      <div className="mt-4">
        <p className="text-2xl font-bold tracking-tight text-ink-900 tabular">{value}</p>
        {(sub || action) && (
          <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-ink-500">
            <span className="min-w-0 truncate">{sub}</span>
            {action}
          </div>
        )}
      </div>
    </div>
  )
  return to ? <Link to={to} className="block h-full">{inner}</Link> : inner
}
