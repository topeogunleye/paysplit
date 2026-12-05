import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from './Button'

export function Pagination({ page, pages, total, onPage, label = 'items' }: {
  page: number; pages: number; total: number; onPage: (p: number) => void; label?: string
}) {
  if (pages <= 1) return null
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 border-t border-ink-200 px-5 py-3">
      <p className="text-sm text-ink-500">
        Page {page} of {pages} <span className="hidden sm:inline">· {total} {label}</span>
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page">
          <ChevronLeft className="size-4" aria-hidden /> <span className="hidden sm:inline">Previous</span>
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onPage(page + 1)} disabled={page >= pages} aria-label="Next page">
          <span className="hidden sm:inline">Next</span> <ChevronRight className="size-4" aria-hidden />
        </Button>
      </div>
    </nav>
  )
}
