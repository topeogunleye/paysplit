import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-[var(--radius-card)] border border-ink-200 bg-white shadow-[var(--shadow-card)]', className)} {...props} />
}

export function CardHeader({ title, description, action, as: H = 'h2', id }: {
  title: ReactNode; description?: ReactNode; action?: ReactNode; as?: 'h2' | 'h3'; id?: string
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
      <div className="min-w-0">
        <H id={id} className="text-base font-semibold text-ink-900">{title}</H>
        {description && <p className="mt-0.5 text-sm text-ink-500">{description}</p>}
      </div>
      {action}
    </div>
  )
}
