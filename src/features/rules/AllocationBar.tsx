import type { RuleSummary } from '@/api/types'
import { Money } from '@/components/ui/Money'
import { formatMoney } from '@/lib/money'

const FALLBACK = ['#33a7f5', '#22d3ee', '#111827', '#0f4c5c', '#1e3a8a', '#5cb9f7', '#8b5cf6', '#34c759']

/**
 * Segmented allocation progress bar + legend matching Figma Split Rules.
 */
export function AllocationBar({ summary }: { summary: RuleSummary }) {
  const segs = summary.segments.map((s, i) => ({ ...s, color: s.color ?? FALLBACK[i % FALLBACK.length] }))
  const base = summary.baselineSalary

  return (
    <div>
      <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-[#ebebeb]" aria-hidden>
        {segs.map((s) => (
          <span
            key={s.ruleId}
            style={{ width: `${Math.min(s.percent, 100)}%`, background: s.color }}
            className="h-full border-r border-white/70 last:border-r-0"
          />
        ))}
      </div>

      <ul className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-700">
        {segs.map((s) => (
          <li key={s.ruleId} className="inline-flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} aria-hidden />
            <span className="font-medium text-ink-900">{s.destinationName}</span>
            <span className="text-ink-500 tabular">({formatMoney(s.amount)} · {s.percent}%)</span>
          </li>
        ))}
        <li className="inline-flex items-center gap-2">
          <span className="size-2.5 shrink-0 rounded-full bg-[#d7d7d7]" aria-hidden />
          <span className="font-medium text-ink-900">Spend Balance</span>
          <span className="text-ink-500 tabular">
            (<Money kobo={summary.remainder} /> · {summary.remainderPercent}%)
          </span>
        </li>
      </ul>
      {base == null && (
        <p className="mt-3 text-xs text-ink-500">Set your monthly salary to see exact amounts for percentage rules.</p>
      )}
    </div>
  )
}
