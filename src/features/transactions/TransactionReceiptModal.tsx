import { Copy, Download, ExternalLink } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { useTransaction } from '@/api/hooks'
import { StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Money } from '@/components/ui/Money'
import { ErrorState, LoadingBlock } from '@/components/ui/States'
import { cleanName, formatDateTime } from '@/lib/format'
import { TX_TYPE_LABEL } from './labels'

/** Figma Transaction Details modal with live receipt query and print/full-view options. */
export function TransactionReceiptModal({
  transactionId,
  onClose,
}: {
  transactionId?: string
  onClose: () => void
}) {
  const q = useTransaction(transactionId)
  const t = q.data

  return (
    <Dialog
      open={!!transactionId}
      onOpenChange={(o) => !o && onClose()}
      title="Transaction Details"
      size="md"
    >
      {q.isPending ? (
        <LoadingBlock rows={4} label="Loading transaction receipt" />
      ) : q.isError ? (
        <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
      ) : t ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between rounded-2xl border border-ink-150 bg-[#f8fbff] p-4">
            <div>
              <p className="text-xs text-ink-500">
                {t.direction === 'in' ? 'Total Credited Amount' : 'Total Disbursed Amount'}
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-ink-900 tabular">
                <Money kobo={t.amount} currency={t.currency} />
              </p>
            </div>
            <StatusBadge status={t.status} />
          </div>

          <dl className="divide-y divide-ink-150 text-sm">
            <Row
              label="Recipient / Destination"
              value={cleanName(t.recipient?.name ?? t.destination.name)}
            />
            <Row
              label="Destination Type"
              value={TX_TYPE_LABEL[t.type] ?? t.type}
            />
            {t.recipient?.bankName && (
              <Row
                label="Bank"
                value={`${t.recipient.bankName}${t.recipient.maskedAccountNumber ? ` · ${t.recipient.maskedAccountNumber}` : ''}`}
              />
            )}
            <Row label="Timestamp" value={formatDateTime(t.completedAt ?? t.createdAt)} />
            <Row
              label="Settlement Reference"
              value={
                <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                  {t.reference}
                  <button
                    type="button"
                    aria-label="Copy reference"
                    onClick={() =>
                      navigator.clipboard.writeText(t.reference).then(
                        () => toast.success('Reference copied'),
                        () => toast.error('Could not copy reference'),
                      )
                    }
                    className="grid size-6 place-items-center rounded hover:bg-ink-100"
                  >
                    <Copy className="size-3.5" aria-hidden />
                  </button>
                </span>
              }
            />
            {t.providerReference && (
              <Row
                label="Provider Reference"
                value={<span className="font-mono text-xs break-all">{t.providerReference}</span>}
              />
            )}
            {t.narration && <Row label="Narration" value={t.narration} />}
          </dl>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink-150 pt-4">
            <Link
              to={`/transactions/${t.id}`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1b77b5] hover:text-[#1f6493] hover:underline"
            >
              Full receipt page <ExternalLink className="size-3.5" aria-hidden />
            </Link>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Download className="size-4" aria-hidden /> Export
            </Button>
          </div>
        </div>
      ) : null}
    </Dialog>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="shrink-0 text-ink-500">{label}</dt>
      <dd className="text-right font-medium text-ink-900">{value}</dd>
    </div>
  )
}
