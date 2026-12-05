import type { RuleSummary } from '@/api/types'
import { Money } from '@/components/ui/Money'
import { formatMoney } from '@/lib/money'

const FALLBACK = ['#157f3d', '#f5b82a', '#4ba3f2', '#8b3df5', '#ec4899', '#14b8a6', '#f5582a', '#e5484d']

/**
 * Stacked bar of how the salary is partitioned by active rules. The bar is
 * decorative; the same information is in the legend as text for screen readers.
 */
export function AllocationBar({ summary }: { summary: RuleSummary }) {
  const segs = summary.segments.map((s, i) => ({ ...s, color: s.color ?? FALLBACK[i % FALLBACK.length] }))
  const base = summary.baselineSalary
  return (
    <div>
      <div className="flex h-4 w-full overflow-hidden rounded-full bg-ink-200" aria-hidden>
        {segs.map((s) => (
          <span key={s.ruleId} style={{ width: `${Math.min(s.percent, 100)}%`, background: s.color }} className="h-full border-r-2 border-white last:border-r-0" />
        ))}
      </div>
      <ul className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {segs.map((s) => (
          <li key={s.ruleId} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} aria-hidden />
            <span className="min-w-0 flex-1 truncate text-ink-700">{s.destinationName}</span>
            <span className="tabular text-ink-900">{formatMoney(s.amount)}</span>
            <span className="w-12 text-right text-xs text-ink-500 tabular">{s.percent}%</span>
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span className="size-2.5 shrink-0 rounded-full bg-ink-300" aria-hidden />
          <span className="flex-1 text-ink-700">Stays in salary account</span>
          <Money kobo={summary.remainder} className="text-ink-900" />
          <span className="w-12 text-right text-xs text-ink-500 tabular">{summary.remainderPercent}%</span>
        </li>
      </ul>
      {base == null && <p className="mt-3 text-xs text-ink-500">Set your monthly salary to see exact amounts for percentage rules.</p>}
    </div>
  )
}
