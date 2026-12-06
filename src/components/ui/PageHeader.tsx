import type { ReactNode } from 'react'
import { Link } from 'react-router'

export interface Crumb {
  label: string
  to?: string
}

export function PageHeader({
  title,
  description,
  actions,
  back,
  breadcrumbs,
}: {
  title: string
  description?: ReactNode
  actions?: ReactNode
  back?: ReactNode
  breadcrumbs?: Crumb[]
}) {
  return (
    <header className="mb-6">
      {back}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-ink-900 sm:text-[26px]">{title}</h1>
          {breadcrumbs && breadcrumbs.length > 0 ? (
            <nav aria-label="Breadcrumb" className="mt-1 flex flex-wrap items-center gap-1.5 text-sm">
              {breadcrumbs.map((c, i) => (
                <span key={c.label} className="inline-flex items-center gap-1.5">
                  {i > 0 && <span className="text-ink-400" aria-hidden>/</span>}
                  {c.to ? (
                    <Link to={c.to} className="font-medium text-[#1b77b5] hover:text-[#1f6493] hover:underline">{c.label}</Link>
                  ) : (
                    <span className="text-ink-500">{c.label}</span>
                  )}
                </span>
              ))}
            </nav>
          ) : description ? (
            <p className="mt-1 text-sm text-ink-500">{description}</p>
          ) : null}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  )
}
