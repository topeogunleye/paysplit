import { useState } from 'react'
import { Link } from 'react-router'
import { Plus, Split } from 'lucide-react'
import { useRule } from '@/api/hooks'
import type { DestinationType, LinkedRule } from '@/api/types'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { formatDate } from '@/lib/format'
import { RuleFormDialog } from './RuleFormDialog'

/** "Linked split rule" panel on wallet/beneficiary detail: reconfigure in place (PRD goal). */
export function LinkedRuleCard({ rule, destinationType, destinationId, destinationName }: {
  rule: LinkedRule | null; destinationType: DestinationType; destinationId: string; destinationName: string
}) {
  const [open, setOpen] = useState(false)
  const full = useRule(open && rule ? rule.id : undefined)
  const param = destinationType === 'wallet' ? 'walletId' : 'beneficiaryId'
  return (
    <Card>
      <CardHeader title="Split rule" />
      <div className="p-5">
        {rule ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium">{rule.name}</p>
                <p className="text-2xl font-semibold">{rule.displayValue}</p>
                <p className="mt-1 text-xs text-ink-500">Priority #{rule.priority} · updated {formatDate(rule.updatedAt)}</p>
              </div>
              <StatusBadge status={rule.status} />
            </div>
            <Button variant="secondary" size="sm" className="mt-4" onClick={() => setOpen(true)} loading={open && full.isPending}>
              <Split className="size-4" aria-hidden /> Reconfigure rule
            </Button>
            <RuleFormDialog open={open && !!full.data} onOpenChange={setOpen} rule={full.data} />
          </>
        ) : (
          <>
            <Badge>No rule</Badge>
            <p className="mt-2 text-sm text-ink-600">Nothing is split here automatically yet.</p>
            <Link to={`/rules?new=1&destinationType=${destinationType}&${param}=${destinationId}&name=${encodeURIComponent(destinationName)}`}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-600 px-3 text-sm font-semibold text-white hover:bg-brand-700">
              <Plus className="size-4" aria-hidden /> Create split rule
            </Link>
          </>
        )}
      </div>
    </Card>
  )
}
