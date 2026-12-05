import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, ArrowUpRight, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { errorMessage, isApiError } from '@/api/client'
import { useDashboard, useDeleteWallet, useMoveFromWallet, useWallet, useWalletTx } from '@/api/hooks'
import type { WalletDetail } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ConfirmDialog, Dialog } from '@/components/ui/Dialog'
import { Money } from '@/components/ui/Money'
import { MoneyField } from '@/components/ui/MoneyField'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { Progress } from '@/components/ui/Progress'
import { Segmented } from '@/components/ui/Segmented'
import { Alert, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/States'
import { formatMoney, groupDigits, koboToInput, parseNairaToKobo } from '@/lib/money'
import { LinkedRuleCard } from '@/features/rules/LinkedRuleCard'
import { TxList } from '@/features/transactions/TxList'
import { WalletFormDialog } from './WalletFormDialog'

export default function WalletDetailPage() {
  const { id = '' } = useParams()
  const q = useWallet(id)
  const back = <Link to="/wallets" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-ink-600 hover:text-ink-900"><ArrowLeft className="size-4" aria-hidden /> Wallets</Link>
  if (q.isPending) return <><PageHeader title="Wallet" back={back} /><Card><LoadingBlock /></Card></>
  if (q.isError) return <><PageHeader title="Wallet" back={back} /><Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card></>
  return <Detail w={q.data} back={back} />
}

function Detail({ w, back }: { w: WalletDetail; back: React.ReactNode }) {
  const [edit, setEdit] = useState(false)
  const [move, setMove] = useState(false)
  const [del, setDel] = useState(false)
  const dash = useDashboard()
  const verified = dash.data?.onboarding.kycStatus === 'approved'

  return (
    <>
      <PageHeader title={w.name} description={w.category.name} back={back}
        actions={<>
          <Button variant="secondary" onClick={() => setEdit(true)}><Pencil className="size-4" aria-hidden /> Edit</Button>
          <Button variant="secondary" onClick={() => setDel(true)} aria-label="Delete wallet"><Trash2 className="size-4" aria-hidden /></Button>
        </>} />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div className="h-1.5" style={{ background: w.accentHex }} aria-hidden />
            <div className="p-5">
              <p className="text-sm text-ink-600">Available balance</p>
              <p className="mt-1 text-3xl font-semibold"><Money kobo={w.stats.availableBalance} currency={w.currency} /></p>
              {w.targetAmount != null && (
                <div className="mt-4 max-w-md">
                  <div className="mb-1 flex justify-between text-sm"><span className="text-ink-600">{w.progressPercent ?? 0}% of <Money kobo={w.targetAmount} /></span>
                    <span className="text-ink-500"><Money kobo={Math.max(w.targetAmount - w.balance, 0)} /> to go</span></div>
                  <Progress value={w.progressPercent ?? 0} label="Progress towards target" color={w.accentHex} />
                </div>
              )}
              <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-ink-200 pt-4 text-sm">
                <div><dt className="text-ink-500">Total allocated</dt><dd className="font-semibold"><Money kobo={w.stats.totalAllocated} /></dd></div>
                <div><dt className="text-ink-500">Moved back to salary</dt><dd className="font-semibold"><Money kobo={w.stats.totalMovedBack} /></dd></div>
              </dl>
              <Button className="mt-5" onClick={() => setMove(true)} disabled={!verified || w.stats.availableBalance <= 0}>
                <ArrowUpRight className="size-4" aria-hidden /> Move to salary account
              </Button>
              {!verified && dash.data && <p className="mt-2 text-xs text-ink-500">Available after identity verification.</p>}
            </div>
          </Card>
          <WalletTransactions id={w.id} />
        </div>
        <LinkedRuleCard rule={w.linkedRule} destinationType="wallet" destinationId={w.id} destinationName={w.name} />
      </div>

      <WalletFormDialog open={edit} onOpenChange={setEdit} wallet={w} />
      <MoveDialog open={move} onOpenChange={setMove} w={w} />
      <DeleteWallet open={del} onOpenChange={setDel} w={w} />
    </>
  )
}

function WalletTransactions({ id }: { id: string }) {
  const [filter, setFilter] = useState<'all' | 'allocated' | 'moved'>('all')
  const [page, setPage] = useState(1)
  const q = useWalletTx(id, { filter, page, limit: 10 })
  return (
    <Card>
      <CardHeader title="Transactions" action={<Segmented label="Filter wallet transactions" value={filter} onChange={(v) => { setFilter(v); setPage(1) }}
        options={[{ value: 'all', label: 'All' }, { value: 'allocated', label: 'Allocated' }, { value: 'moved', label: 'Moved' }]} />} />
      <div className="mt-3">
        {q.isPending ? <LoadingBlock label="Loading transactions" />
          : q.isError ? <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
          : q.data.data.length === 0 ? <EmptyState title="No transactions yet" description="Splits into this wallet will show here." />
          : <><TxList items={q.data.data} signed="wallet" /><Pagination page={page} pages={q.data.pagination.pages} total={q.data.pagination.total} onPage={setPage} /></>}
      </div>
    </Card>
  )
}

function MoveDialog({ open, onOpenChange, w }: { open: boolean; onOpenChange: (o: boolean) => void; w: WalletDetail }) {
  const [amount, setAmount] = useState('')
  const [error, setError] = useState<string>()
  const move = useMoveFromWallet(w.id)
  const max = w.stats.availableBalance

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const kobo = parseNairaToKobo(amount)
    if (!kobo || kobo < 100) return setError('Enter an amount of at least ₦1.00')
    if (kobo > max) return setError(`You can move up to ${formatMoney(max)}.`)
    setError(undefined)
    try {
      await move.mutateAsync(kobo)
      toast.success(`${formatMoney(kobo)} moved to your salary account`)
      setAmount('')
      onOpenChange(false)
    } catch (err) {
      setError(isApiError(err) && err.code === 'INSUFFICIENT_BALANCE' ? 'This wallet doesn’t have enough available balance.' : errorMessage(err))
    }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Move to salary account" size="sm"
      description={`From ${w.name}. Available: ${formatMoney(max)}`}
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" form="move-form" loading={move.isPending}>Move money</Button></>}>
      <form id="move-form" noValidate onSubmit={submit} className="space-y-3">
        <MoneyField label="Amount" value={amount} onChange={setAmount} error={error} autoFocus />
        <Button variant="link" onClick={() => setAmount(groupDigits(koboToInput(max)))}>Move everything ({formatMoney(max)})</Button>
      </form>
    </Dialog>
  )
}

function DeleteWallet({ open, onOpenChange, w }: { open: boolean; onOpenChange: (o: boolean) => void; w: WalletDetail }) {
  const del = useDeleteWallet()
  const navigate = useNavigate()
  const notEmpty = w.balance > 0
  return (
    <ConfirmDialog open={open} onOpenChange={onOpenChange} title={`Delete ${w.name}?`}
      description={w.linkedRule ? 'Its split rule will be deleted too. This can’t be undone.' : 'This can’t be undone.'}
      confirmLabel="Delete wallet" loading={del.isPending}
      onConfirm={() => {
        if (notEmpty) return
        del.mutate(w.id, {
          onSuccess: () => { toast.success('Wallet deleted'); navigate('/wallets', { replace: true }) },
          onError: (e) => toast.error(isApiError(e) && e.code === 'WALLET_NOT_EMPTY' ? 'Move the money out of this wallet before deleting it.' : errorMessage(e)),
        })
      }}>
      {notEmpty && <Alert tone="warn" title="This wallet still has money">Move {formatMoney(w.balance)} to your salary account first, then delete it.</Alert>}
    </ConfirmDialog>
  )
}
