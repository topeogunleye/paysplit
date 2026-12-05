import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Pause, Pencil, Play, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useBeneficiary, useBeneficiaryTx, useDeleteBeneficiary, useUpdateBeneficiary } from '@/api/hooks'
import type { BeneficiaryDetail } from '@/api/types'
import { StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/Dialog'
import { Money } from '@/components/ui/Money'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/States'
import { cleanName, formatDate } from '@/lib/format'
import { LinkedRuleCard } from '@/features/rules/LinkedRuleCard'
import { TxList } from '@/features/transactions/TxList'
import { BeneficiaryFormDialog } from './BeneficiaryFormDialog'

export default function BeneficiaryDetailPage() {
  const { id = '' } = useParams()
  const q = useBeneficiary(id)
  const back = <Link to="/beneficiaries" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-ink-600 hover:text-ink-900"><ArrowLeft className="size-4" aria-hidden /> Beneficiaries</Link>
  if (q.isPending) return <><PageHeader title="Beneficiary" back={back} /><Card><LoadingBlock /></Card></>
  if (q.isError) return <><PageHeader title="Beneficiary" back={back} /><Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card></>
  return <Detail b={q.data} back={back} />
}

function Detail({ b, back }: { b: BeneficiaryDetail; back: React.ReactNode }) {
  const [edit, setEdit] = useState(false)
  const [del, setDel] = useState(false)
  const update = useUpdateBeneficiary(b.id)
  const remove = useDeleteBeneficiary()
  const navigate = useNavigate()
  const name = cleanName(b.accountName)
  const paused = b.status === 'paused'

  return (
    <>
      <PageHeader title={name} description={`${b.bankName} · ${b.category.name}`} back={back}
        actions={<>
          <Button variant="secondary" loading={update.isPending}
            onClick={() => update.mutate({ status: paused ? 'active' : 'paused' }, {
              onSuccess: () => toast.success(paused ? `${name} resumed` : `${name} paused — splits will skip them`),
              onError: (e) => toast.error(errorMessage(e)),
            })}>
            {paused ? <><Play className="size-4" aria-hidden /> Resume</> : <><Pause className="size-4" aria-hidden /> Pause</>}
          </Button>
          <Button variant="secondary" onClick={() => setEdit(true)}><Pencil className="size-4" aria-hidden /> Edit</Button>
          <Button variant="secondary" onClick={() => setDel(true)} aria-label="Delete beneficiary"><Trash2 className="size-4" aria-hidden /></Button>
        </>} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-ink-600">Total sent</p>
                <p className="mt-1 text-3xl font-semibold"><Money kobo={b.totalAllocated} /></p>
              </div>
              <StatusBadge status={b.status} />
            </div>
            <dl className="mt-5 grid gap-4 border-t border-ink-200 pt-4 text-sm sm:grid-cols-2">
              <Item label="Account name" value={name} />
              <Item label="Account number" value={<span className="tabular">{b.accountNumber}</span>} />
              <Item label="Bank" value={b.bankName} />
              <Item label="Narration" value={b.narration || '—'} />
              <Item label="Next split" value={b.nextSplitDate ? formatDate(b.nextSplitDate) : 'No active rule'} />
              <Item label="Added" value={formatDate(b.createdAt)} />
            </dl>
          </Card>
          <Transfers id={b.id} />
        </div>
        <LinkedRuleCard rule={b.linkedRule} destinationType="beneficiary" destinationId={b.id} destinationName={name} />
      </div>
      <BeneficiaryFormDialog open={edit} onOpenChange={setEdit} beneficiary={b} />
      <ConfirmDialog open={del} onOpenChange={setDel} title={`Delete ${name}?`}
        description={b.linkedRule ? 'Their split rule will be deleted too. Past transfers stay in your history.' : 'Past transfers stay in your history.'}
        confirmLabel="Delete beneficiary" loading={remove.isPending}
        onConfirm={() => remove.mutate(b.id, {
          onSuccess: () => { toast.success('Beneficiary deleted'); navigate('/beneficiaries', { replace: true }) },
          onError: (e) => toast.error(errorMessage(e)),
        })} />
    </>
  )
}

const Item = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div><dt className="text-ink-500">{label}</dt><dd className="font-medium text-ink-900">{value}</dd></div>
)

function Transfers({ id }: { id: string }) {
  const [page, setPage] = useState(1)
  const q = useBeneficiaryTx(id, { page, limit: 10 })
  return (
    <Card>
      <CardHeader title="Transfer history" />
      <div className="mt-3">
        {q.isPending ? <LoadingBlock label="Loading transfers" />
          : q.isError ? <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
          : q.data.data.length === 0 ? <EmptyState title="No transfers yet" description="Transfers from your splits will appear here." />
          : <><TxList items={q.data.data} /><Pagination page={page} pages={q.data.pagination.pages} total={q.data.pagination.total} onPage={setPage} /></>}
      </div>
    </Card>
  )
}
