import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ArrowLeft, ArrowUpRight, Check, Copy, Download, Eye, EyeOff, Pause, Pencil, Play, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useBeneficiary, useBeneficiaryTx, useDeleteBeneficiary, useUpdateBeneficiary } from '@/api/hooks'
import type { BeneficiaryDetail, Transaction } from '@/api/types'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, KpiCard } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/Dialog'
import { Money } from '@/components/ui/Money'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/States'
import { LinkedRuleCard } from '@/features/rules/LinkedRuleCard'
import { TransactionReceiptModal } from '@/features/transactions/TransactionReceiptModal'
import { TX_TYPE_LABEL } from '@/features/transactions/labels'
import { cleanName, formatDateTime } from '@/lib/format'
import { BeneficiaryFormDialog } from './BeneficiaryFormDialog'

export default function BeneficiaryDetailPage() {
  const { id = '' } = useParams()
  const q = useBeneficiary(id)
  const back = (
    <Link to="/destinations?tab=beneficiaries" className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-ink-900">
      <ArrowLeft className="size-4" aria-hidden /> Destinations
    </Link>
  )
  if (q.isPending) return <><PageHeader title="Beneficiary" back={back} /><Card><LoadingBlock /></Card></>
  if (q.isError) return <><PageHeader title="Beneficiary" back={back} /><Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card></>
  return <Detail b={q.data} back={back} />
}

function Detail({ b, back }: { b: BeneficiaryDetail; back: React.ReactNode }) {
  const [params, setParams] = useSearchParams()
  const [edit, setEdit] = useState(params.get('edit') === '1')
  const [del, setDel] = useState(false)
  const [copied, setCopied] = useState(false)
  const [revealAcct, setRevealAcct] = useState(false)
  const update = useUpdateBeneficiary(b.id)
  const remove = useDeleteBeneficiary()
  const navigate = useNavigate()
  const name = cleanName(b.accountName)
  const paused = b.status === 'paused'

  function onEditChange(open: boolean) {
    setEdit(open)
    if (!open && params.get('edit')) setParams({}, { replace: true })
  }

  return (
    <>
      <PageHeader
        title={name}
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Destinations', to: '/destinations?tab=beneficiaries' }, { label: name }]}
        back={back}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              loading={update.isPending}
              onClick={() =>
                update.mutate(
                  { status: paused ? 'active' : 'paused' },
                  {
                    onSuccess: () => toast.success(paused ? `${name} resumed` : `${name} paused — splits will skip them`),
                    onError: (e) => toast.error(errorMessage(e)),
                  },
                )
              }
            >
              {paused ? <><Play className="size-4" aria-hidden /> Resume</> : <><Pause className="size-4" aria-hidden /> Pause</>}
            </Button>
            <Button variant="secondary" onClick={() => setEdit(true)}>
              <Pencil className="size-4" aria-hidden /> Edit
            </Button>
            <Button variant="secondary" onClick={() => setDel(true)} aria-label="Delete beneficiary">
              <Trash2 className="size-4 text-danger-600" aria-hidden />
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Left Sidebar Column matching Figma */}
        <div className="space-y-4">
          <KpiCard
            label="Total Allocated"
            value={<Money kobo={b.totalAllocated} />}
            sub="Cumulative salary split"
          />

          <LinkedRuleCard
            rule={b.linkedRule}
            destinationType="beneficiary"
            destinationId={b.id}
            destinationName={name}
          />

          <Card className="p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs text-ink-500">Account Number:</p>
                <p className="mt-0.5 text-2xl font-bold tracking-tight text-ink-900 tabular">
                  {revealAcct ? b.accountNumber : b.maskedAccountNumber}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label={revealAcct ? 'Hide account number' : 'Reveal account number'}
                  onClick={() => setRevealAcct((v) => !v)}
                  className="grid size-8 place-items-center rounded-lg text-ink-600 hover:bg-ink-100"
                >
                  {revealAcct ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                </button>
                <button
                  type="button"
                  aria-label="Copy account number"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(b.accountNumber)
                      setCopied(true)
                      toast.success('Account number copied')
                      setTimeout(() => setCopied(false), 1800)
                    } catch {
                      toast.error('Could not copy account number')
                    }
                  }}
                  className="grid size-8 place-items-center rounded-lg text-ink-600 hover:bg-ink-100"
                >
                  {copied ? <Check className="size-4 text-success-700" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                </button>
              </div>
            </div>
            <dl className="mt-4 space-y-3 border-t border-ink-150 pt-4 text-sm">
              <div><dt className="text-xs text-ink-500">Account Name:</dt><dd className="font-semibold text-ink-900">{name}</dd></div>
              <div><dt className="text-xs text-ink-500">Bank Name:</dt><dd className="font-semibold text-ink-900">{b.bankName}</dd></div>
              <div><dt className="text-xs text-ink-500">Category</dt><dd className="mt-0.5"><Badge>{b.category.name}</Badge></dd></div>
              <div><dt className="text-xs text-ink-500">Narration:</dt><dd className="text-ink-700">{b.narration || '—'}</dd></div>
            </dl>
          </Card>
        </div>

        {/* Right Transfer History Table */}
        <Transfers id={b.id} />
      </div>

      <BeneficiaryFormDialog open={edit} onOpenChange={onEditChange} beneficiary={b} />
      <ConfirmDialog
        open={del}
        onOpenChange={setDel}
        title={`Delete ${name}?`}
        description={b.linkedRule ? 'Their split rule will be deleted too. Past transfers stay in your history.' : 'Past transfers stay in your history.'}
        confirmLabel="Delete beneficiary"
        loading={remove.isPending}
        onConfirm={() =>
          remove.mutate(b.id, {
            onSuccess: () => { toast.success('Beneficiary deleted'); navigate('/destinations?tab=beneficiaries', { replace: true }) },
            onError: (e) => toast.error(errorMessage(e)),
          })
        }
      />
    </>
  )
}

function Transfers({ id }: { id: string }) {
  const [page, setPage] = useState(1)
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null)
  const q = useBeneficiaryTx(id, { page, limit: 10 })

  return (
    <Card>
      <CardHeader title="Transfer History" />
      <div className="mt-4">
        {q.isPending ? (
          <LoadingBlock label="Loading transfers" />
        ) : q.isError ? (
          <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
        ) : q.data.data.length === 0 ? (
          <EmptyState title="No transfers yet" description="Transfers from your splits will appear here." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-y border-ink-150 bg-[#fbfbfb] text-xs font-medium text-ink-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Reference</th>
                    <th className="px-3 py-3 font-medium">Destination</th>
                    <th className="px-3 py-3 font-medium">Category</th>
                    <th className="px-3 py-3 font-medium">Date</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-3 py-3 text-right font-medium">Amount</th>
                    <th className="w-10 pr-4" aria-label="Receipt" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-150">
                  {q.data.data.map((t) => (
                    <tr key={t.id} className="cursor-pointer hover:bg-ink-50" onClick={() => setSelectedTx(t)}>
                      <td className="px-5 py-3.5 font-mono text-xs whitespace-nowrap text-ink-700">{t.reference}</td>
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-danger-50 text-danger-600" aria-hidden>
                            <ArrowUpRight className="size-3.5" />
                          </span>
                          <span className="max-w-[180px] truncate font-medium text-ink-900">{cleanName(t.title)}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3.5"><Badge>{TX_TYPE_LABEL[t.type] ?? t.type}</Badge></td>
                      <td className="px-3 py-3.5 text-xs whitespace-nowrap text-ink-500">{formatDateTime(t.createdAt)}</td>
                      <td className="px-3 py-3.5"><StatusBadge status={t.status} /></td>
                      <td className="px-3 py-3.5 text-right font-semibold text-danger-600 tabular">
                        <Money kobo={t.signedAmount} currency={t.currency} signed />
                      </td>
                      <td className="pr-4 text-right text-ink-500">
                        <Download className="ml-auto size-4" aria-hidden />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={page}
              pages={q.data.pagination.pages}
              total={q.data.pagination.total}
              shown={q.data.data.length}
              onPage={setPage}
              label="transfers"
            />
          </>
        )}
      </div>

      <TransactionReceiptModal transactionId={selectedTx?.id} onClose={() => setSelectedTx(null)} />
    </Card>
  )
}
