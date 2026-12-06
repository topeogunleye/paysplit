import { useMemo } from 'react'
import { toast } from 'sonner'
import { useNavigate } from 'react-router'
import { errorMessage } from '@/api/client'
import { useRules, useRunNow } from '@/api/hooks'
import { Badge } from '@/components/ui/Badge'
import { ConfirmDialog } from '@/components/ui/Dialog'
import { LoadingBlock } from '@/components/ui/States'
import { cleanName } from '@/lib/format'
import { formatMoney } from '@/lib/money'

/** Manual "Run Now" confirmation with rule-by-rule preview before executing. */
export function RunNowDialog({ open, onOpenChange, balance }: { open: boolean; onOpenChange: (o: boolean) => void; balance: number }) {
  const run = useRunNow()
  const rulesQ = useRules({ status: 'active', limit: 25 })
  const navigate = useNavigate()

  const preview = useMemo(() => {
    const active = [...(rulesQ.data?.data ?? [])].sort(
      (a, b) => a.priority - b.priority || a.createdAt.localeCompare(b.createdAt),
    )
    let left = balance
    let totalPlanned = 0
    const rows = []
    for (const r of active) {
      const amount = r.plannedAmount
      const willRun = amount > 0 && left >= amount
      if (willRun) {
        left -= amount
        totalPlanned += amount
      }
      rows.push({ rule: r, amount, willRun })
    }
    return { rows, totalPlanned, remaining: left }
  }, [rulesQ.data, balance])

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      tone="primary"
      size="md"
      title="Review & run split now?"
      description={`Active rules run in priority order on your current salary balance of ${formatMoney(balance)}. Rules that exceed remaining funds are skipped.`}
      confirmLabel="Run split"
      loading={run.isPending}
      onConfirm={async () => {
        try {
          const res = await run.mutateAsync()
          onOpenChange(false)
          const skipped = res.skipped?.length ?? 0
          toast.success(skipped ? `Split ran. ${skipped} rule${skipped > 1 ? 's were' : ' was'} skipped.` : 'Split ran successfully.', {
            action: { label: 'View details', onClick: () => navigate(`/split-runs/${res.id}`) },
          })
        } catch (err) {
          onOpenChange(false)
          toast.error(errorMessage(err))
        }
      }}
    >
      {rulesQ.isPending ? (
        <LoadingBlock rows={2} label="Loading active rules" />
      ) : preview.rows.length > 0 ? (
        <div className="space-y-3">
          <ul className="max-h-56 divide-y divide-ink-150 overflow-y-auto rounded-xl border border-ink-150 text-xs">
            {preview.rows.map(({ rule, amount, willRun }) => (
              <li key={rule.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink-900">
                    <span className="mr-1.5 font-mono text-ink-500">#{rule.priority}</span>
                    {rule.name}
                  </p>
                  <p className="truncate text-ink-500">{cleanName(rule.destination.name)} · {rule.displayValue}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-semibold text-ink-900 tabular">{formatMoney(amount)}</span>
                  <Badge tone={willRun ? 'success' : 'warn'}>{willRun ? 'Ready' : 'Skip'}</Badge>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between rounded-xl bg-[#fbfbfb] px-3.5 py-2.5 text-xs">
            <span className="text-ink-500">Estimated remaining in salary account</span>
            <strong className="text-ink-900 tabular">{formatMoney(preview.remaining)}</strong>
          </div>
        </div>
      ) : null}
    </ConfirmDialog>
  )
}
