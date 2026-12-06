import { useState } from 'react'
import { Link } from 'react-router'
import { Plus, RefreshCw, Split } from 'lucide-react'
import { useRule } from '@/api/hooks'
import type { DestinationType, LinkedRule } from '@/api/types'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { formatDate } from '@/lib/format'
import { RuleFormDialog } from './RuleFormDialog'

/** "Linked rule" panel on wallet/beneficiary detail: reconfigure in place. */
export function LinkedRuleCard({
  rule,
  destinationType,
  destinationId,
  destinationName,
  layout = 'vertical',
}: {
  rule: LinkedRule | null
  destinationType: DestinationType
  destinationId: string
  destinationName: string
  layout?: 'vertical' | 'horizontal'
}) {
  const [open, setOpen] = useState(false)
  const full = useRule(open && rule ? rule.id : undefined)
  const param = destinationType === 'wallet' ? 'walletId' : 'beneficiaryId'

  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink-900">Linked Rule</h2>
        {rule && <StatusBadge status={rule.status} />}
      </div>

      {rule ? (
        <div className={layout === 'horizontal' ? 'flex flex-wrap items-center justify-between gap-4' : 'space-y-4'}>
          <div>
            <p className="text-xs text-ink-500">Allocation Method/Value</p>
            <p className="mt-0.5 text-2xl font-bold tracking-tight text-ink-900">{rule.displayValue}</p>
            <p className="mt-1 text-xs text-ink-500">
              {rule.name} · Priority #{rule.priority}
            </p>
          </div>
          <div className={layout === 'horizontal' ? 'flex flex-wrap items-center gap-4' : 'space-y-3'}>
            <p className="text-xs text-ink-500">Last Modified: {formatDate(rule.updatedAt)}</p>
            <Button
              variant="outlineBrand"
              size="sm"
              className={layout === 'vertical' ? 'w-full' : undefined}
              onClick={() => setOpen(true)}
              loading={open && full.isPending}
            >
              <RefreshCw className="size-3.5" aria-hidden /> Reconfigure Rule
            </Button>
          </div>
          <RuleFormDialog open={open && !!full.data} onOpenChange={setOpen} rule={full.data} />
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Split className="size-4 text-ink-400" aria-hidden />
            <Badge>No rule</Badge>
          </div>
          <p className="text-sm text-ink-500">Nothing is split here automatically yet.</p>
          <Link
            to={`/rules?new=1&destinationType=${destinationType}&${param}=${destinationId}&name=${encodeURIComponent(destinationName)}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#33a7f5] px-3.5 text-xs font-semibold text-white hover:bg-[#2986c4]"
          >
            <Plus className="size-4" aria-hidden /> Create split rule
          </Link>
        </div>
      )}
    </Card>
  )
}
