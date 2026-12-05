import { Link } from 'react-router'
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import type { Transaction } from '@/api/types'
import { StatusBadge } from '@/components/ui/Badge'
import { Money } from '@/components/ui/Money'
import { cleanName, formatDateTime } from '@/lib/format'
import { cn } from '@/lib/cn'
import { TX_TYPE_LABEL } from './labels'


/**
 * One list for every transaction view. Rows are links (keyboard + screen-reader
 * friendly), amounts carry a sign *and* a direction label, not just colour.
 * `perspective` flips the sign for wallet views where "in" means money into the wallet.
 */
export function TxList({ items, signed = 'signedAmount' }: { items: Transaction[]; signed?: 'signedAmount' | 'wallet' }) {
  return (
    <ul className="divide-y divide-ink-200">
      {items.map((t) => {
        const amount = signed === 'wallet' ? (t.direction === 'in' ? t.amount : -t.amount) : t.signedAmount
        const incoming = amount > 0
        return (
          <li key={t.id}>
            <Link to={`/transactions/${t.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-ink-50 focus-visible:bg-ink-50">
              <span className={cn('grid size-10 shrink-0 place-items-center rounded-full', incoming ? 'bg-brand-50 text-brand-700' : 'bg-ink-100 text-ink-700')} aria-hidden>
                {incoming ? <ArrowDownLeft className="size-5" /> : <ArrowUpRight className="size-5" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink-900">{cleanName(t.title)}</span>
                <span className="block truncate text-xs text-ink-500">
                  {TX_TYPE_LABEL[t.type] ?? t.type} · {formatDateTime(t.createdAt)}
                </span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <Money kobo={amount} currency={t.currency} signed className="text-sm font-semibold" />
                <span className="sr-only">{incoming ? 'money in' : 'money out'}</span>
                <StatusBadge status={t.status} />
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
