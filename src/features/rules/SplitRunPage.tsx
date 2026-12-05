import { Link, useParams } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { useRun } from '@/api/hooks'
import { StatusBadge } from '@/components/ui/Badge'
import { Card, CardHeader } from '@/components/ui/Card'
import { Money } from '@/components/ui/Money'
import { PageHeader } from '@/components/ui/PageHeader'
import { Alert, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/States'
import { formatDateTime } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { TxList } from '@/features/transactions/TxList'

export default function SplitRunPage() {
  const { id = '' } = useParams()
  const q = useRun(id)
  const back = <Link to="/rules" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-ink-600 hover:text-ink-900"><ArrowLeft className="size-4" aria-hidden /> Split rules</Link>
  if (q.isPending) return <><PageHeader title="Split details" back={back} /><Card><LoadingBlock /></Card></>
  if (q.isError) return <><PageHeader title="Split details" back={back} /><Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card></>
  const r = q.data
  return (
    <>
      <PageHeader title={r.trigger === 'auto' ? 'Automatic split' : 'Manual split'} description={formatDateTime(r.createdAt)} back={back}
        actions={<StatusBadge status={r.status} />} />
      <Card className="p-5">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[['Split base', r.baseAmount], ['To wallets', r.toWallets], ['To beneficiaries', r.toBeneficiaries], ['Transfer fees', r.fees]].map(([l, v]) => (
            <div key={l as string}><dt className="text-xs font-medium tracking-wide text-ink-500 uppercase">{l}</dt><dd className="mt-1 text-lg font-semibold"><Money kobo={v as number} /></dd></div>
          ))}
        </dl>
      </Card>
      {r.skipped.length > 0 && (
        <Alert tone="warn" className="mt-6" title={`${r.skipped.length} rule${r.skipped.length > 1 ? 's were' : ' was'} skipped`}>
          <ul className="mt-1 list-disc pl-5">
            {r.skipped.map((s, i) => <li key={s.ruleId ?? i}>{s.name ?? 'Rule'}{s.amount != null && ` (${formatMoney(s.amount)})`}{s.reason && ` — ${s.reason}`}</li>)}
          </ul>
        </Alert>
      )}
      <Card className="mt-6">
        <CardHeader title="Movements" />
        <div className="mt-2">
          {r.transactions?.length ? <TxList items={r.transactions} /> : <EmptyState title="No movements" description="Nothing was moved in this run." />}
        </div>
      </Card>
    </>
  )
}
