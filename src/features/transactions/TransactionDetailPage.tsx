import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, Copy, Printer } from 'lucide-react'
import { toast } from 'sonner'
import { useTransaction } from '@/api/hooks'
import type { TransactionDetail } from '@/api/types'
import { StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Money } from '@/components/ui/Money'
import { PageHeader } from '@/components/ui/PageHeader'
import { Alert, ErrorState, LoadingBlock } from '@/components/ui/States'
import { Logo } from '@/components/layout/Logo'
import { cleanName, formatDateTime } from '@/lib/format'
import { TX_TYPE_LABEL } from './labels'

const STATUS_NOTE: Record<string, [tone: 'warn' | 'danger' | 'info', text: string]> = {
  pending: ['warn', 'This transfer is on its way. Most complete within minutes; we’ll notify you when it does.'],
  processing: ['warn', 'This transfer is being processed by the bank. We’ll notify you when it completes.'],
  retrying: ['warn', 'The first attempt didn’t go through. We’re retrying automatically — you won’t be charged twice.'],
  failed: ['danger', 'This transfer failed and the money stayed in your salary account.'],
  reversed: ['info', 'This transfer was reversed and the money returned to your salary account.'],
}

export default function TransactionDetailPage() {
  const { id = '' } = useParams()
  const q = useTransaction(id)
  const back = <Link to="/transactions" className="no-print mb-3 inline-flex items-center gap-1 text-sm font-medium text-ink-600 hover:text-ink-900"><ArrowLeft className="size-4" aria-hidden /> Transactions</Link>
  if (q.isPending) return <><PageHeader title="Transaction" back={back} /><Card><LoadingBlock /></Card></>
  if (q.isError) return <><PageHeader title="Transaction" back={back} /><Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card></>
  return <Receipt t={q.data} back={back} />
}

function Receipt({ t, back }: { t: TransactionDetail; back: React.ReactNode }) {
  const [generatedAt] = useState(() => new Date())
  const note = STATUS_NOTE[t.status]
  const rows: [string, React.ReactNode][] = [
    ['Type', TX_TYPE_LABEL[t.type] ?? t.type],
    ['Date', formatDateTime(t.createdAt)],
    ['Completed', t.completedAt ? formatDateTime(t.completedAt) : '—'],
    [t.direction === 'in' ? 'Received into' : 'Recipient', cleanName(t.recipient?.name ?? t.destination.name)],
    ...(t.recipient?.bankName ? [['Bank', `${t.recipient.bankName} · ${t.recipient.maskedAccountNumber ?? ''}`] as [string, string]] : []),
    ['Category', t.category?.name ?? '—'],
    ['Narration', t.narration || '—'],
    ['Amount', <Money key="a" kobo={t.amount} currency={t.currency} />],
    ['Fee', <Money key="f" kobo={t.fee} currency={t.currency} />],
    ['Reference', <CopyText key="r" text={t.reference} />],
    ...(t.providerReference ? [['Provider reference', <span key="p" className="font-mono text-xs break-all">{t.providerReference}</span>] as [string, React.ReactNode]] : []),
  ]
  return (
    <>
      <PageHeader title="Transaction details" breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Transactions', to: '/transactions' }, { label: t.reference }]} back={back}
        actions={<Button variant="secondary" className="no-print" onClick={() => window.print()}><Printer className="size-4" aria-hidden /> Download receipt</Button>} />
      {note && <Alert tone={note[0]} className="no-print mb-6">{note[1]}</Alert>}
      <Card className="mx-auto max-w-xl p-6 sm:p-8 print:border-0 print:shadow-none">
        <div className="hidden print:mb-6 print:block"><Logo /></div>
        <div className="text-center">
          <p className="text-sm text-ink-600">{cleanName(t.title)}</p>
          <p className="mt-2 text-4xl font-semibold tracking-tight"><Money kobo={t.signedAmount} currency={t.currency} signed /></p>
          <div className="mt-3"><StatusBadge status={t.status} /></div>
        </div>
        <dl className="mt-8 divide-y divide-dashed divide-ink-200 border-t border-ink-200 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-6 py-3">
              <dt className="shrink-0 text-ink-500">{k}</dt>
              <dd className="text-right font-medium text-ink-900">{v}</dd>
            </div>
          ))}
        </dl>
        {t.splitRuleId && (
          <p className="no-print mt-6 text-center text-sm text-ink-600">
            Sent by one of your <Link to="/rules" className="font-semibold text-brand-700 hover:underline">split rules</Link>.
          </p>
        )}
        <p className="mt-6 hidden text-center text-xs text-ink-500 print:block">PaySplit receipt · generated {formatDateTime(generatedAt)}</p>
      </Card>
    </>
  )
}

function CopyText({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-1 font-mono text-xs">
      {text}
      <button type="button" className="no-print grid size-7 place-items-center rounded hover:bg-ink-100" aria-label="Copy reference"
        onClick={() => navigator.clipboard.writeText(text).then(() => toast.success('Reference copied'), () => toast.error('Couldn’t copy'))}>
        <Copy className="size-3.5" aria-hidden />
      </button>
    </span>
  )
}
