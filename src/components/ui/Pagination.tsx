import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/cn'

function pageNumbers(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1)
  const items: (number | 'ellipsis')[] = [1]
  if (current > 3) items.push('ellipsis')
  for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) items.push(p)
  if (current < total - 2) items.push('ellipsis')
  items.push(total)
  return items
}

export function Pagination({
  page,
  pages,
  total,
  shown,
  onPage,
  label = 'entries',
}: {
  page: number
  pages: number
  total: number
  shown?: number
  onPage: (p: number) => void
  label?: string
}) {
  if (pages <= 1 && total === 0) return null
  const nums = pageNumbers(page, Math.max(1, pages))
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-150 px-5 py-3.5 text-sm">
      <p className="text-ink-500">
        {shown != null ? `Showing ${shown} of ${total} ${label}` : `Page ${page} of ${Math.max(1, pages)} · ${total} ${label}`}
      </p>
      {pages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPage(page - 1)}
            disabled={page <= 1}
            aria-label="Previous page"
            className="grid size-8 place-items-center rounded-full text-ink-600 hover:bg-ink-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          {nums.map((n, i) =>
            n === 'ellipsis' ? (
              <span key={`e-${i}`} className="px-1.5 text-ink-400">…</span>
            ) : (
              <button
                key={n}
                type="button"
                onClick={() => onPage(n)}
                aria-current={n === page ? 'page' : undefined}
                className={cn(
                  'grid size-8 place-items-center rounded-full text-xs font-medium transition-colors',
                  n === page ? 'bg-black text-white' : 'text-ink-600 hover:bg-ink-100',
                )}
              >
                {n}
              </button>
            ),
          )}
          <button
            type="button"
            onClick={() => onPage(page + 1)}
            disabled={page >= pages}
            aria-label="Next page"
            className="grid size-8 place-items-center rounded-full text-ink-600 hover:bg-ink-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </nav>
  )
}
