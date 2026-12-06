import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, ChevronRight, Pencil, RefreshCw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { errorMessage, isApiError } from '@/api/client'
import { useDashboard, useDeleteWallet, useMoveFromWallet, useSalaryAccount, useWallet, useWalletTx } from '@/api/hooks'
import type { Transaction, WalletDetail } from '@/api/types'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, KpiCard } from '@/components/ui/Card'
import { ConfirmDialog, Dialog } from '@/components/ui/Dialog'
import { Money } from '@/components/ui/Money'
import { MoneyField } from '@/components/ui/MoneyField'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { Progress } from '@/components/ui/Progress'
import { Segmented } from '@/components/ui/Segmented'
import { Alert, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/States'
import { LinkedRuleCard } from '@/features/rules/LinkedRuleCard'
import { TransactionReceiptModal } from '@/features/transactions/TransactionReceiptModal'
import { TX_TYPE_LABEL } from '@/features/transactions/labels'
import { cn } from '@/lib/cn'
import { formatMoney, groupDigits, koboToInput, parseNairaToKobo } from '@/lib/money'
import { formatDateTime as fmtDateTime } from '@/lib/format'
import { WalletFormDialog } from './WalletFormDialog'

export default function WalletDetailPage() {
  const { id = '' } = useParams()
  const q = useWallet(id)
  const back = (
    <Link to="/destinations?tab=wallets" className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-ink-900">
      <ArrowLeft className="size-4" aria-hidden /> Destinations
    </Link>
  )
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
      <PageHeader
        title={w.name}
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Destinations', to: '/destinations?tab=wallets' }, { label: w.name }]}
        back={back}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setEdit(true)}>
              <Pencil className="size-4" aria-hidden /> Edit Wallet
            </Button>
            <Button onClick={() => setMove(true)} disabled={!verified || w.stats.availableBalance <= 0}>
              <RefreshCw className="size-4" aria-hidden /> Move to Salary Account
            </Button>
            <Button variant="secondary" onClick={() => setDel(true)} aria-label="Delete wallet">
              <Trash2 className="size-4 text-danger-600" aria-hidden />
            </Button>
          </div>
        }
      />

      {!verified && dash.data && (
        <Alert tone="info" className="mb-6">Moving funds back to your salary account unlocks after identity verification.</Alert>
      )}

      {/* 4 Figma KPI Cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Available Balance"
          value={<Money kobo={w.stats.availableBalance} currency={w.currency} />}
          sub="Available in wallet"
        />
        <KpiCard
          label="Total Allocated"
          value={<Money kobo={w.stats.totalAllocated} currency={w.currency} />}
          sub="Cumulative salary split"
        />
        <KpiCard
          label="Total Moved back"
          value={<Money kobo={w.stats.totalMovedBack} currency={w.currency} />}
          sub="Transferred to main salary"
        />
        <div className="bg-kpi-tint flex flex-col justify-between rounded-2xl border border-[#ebf3fc] p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-ink-700">Goal Progress Target</span>
            <span className="text-xs font-semibold text-ink-900 tabular">{w.progressPercent ?? 0}%</span>
          </div>
          <div className="mt-4">
            <p className="text-xs text-ink-500">
              {w.targetAmount != null ? <>Target: <strong className="text-ink-900"><Money kobo={w.targetAmount} /></strong></> : 'No target set'}
            </p>
            <Progress value={w.progressPercent ?? 0} label="Goal progress" className="mt-2" color={w.accentHex} showThumb={w.targetAmount != null} />
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <LinkedRuleCard
          layout="horizontal"
          rule={w.linkedRule}
          destinationType="wallet"
          destinationId={w.id}
          destinationName={w.name}
        />
        <WalletTransactions id={w.id} />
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
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null)
  const q = useWalletTx(id, { filter, page, limit: 10 })

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
        <h2 className="text-base font-semibold text-ink-900">Wallet Transaction History</h2>
        <Segmented
          label="Filter wallet transactions"
          value={filter}
          onChange={(v) => { setFilter(v); setPage(1) }}
          options={[
            { value: 'all', label: 'All' },
            { value: 'allocated', label: 'Allocated' },
            { value: 'moved', label: 'Moved' },
          ]}
        />
      </div>

      <div className="mt-4">
        {q.isPending ? (
          <LoadingBlock label="Loading transactions" />
        ) : q.isError ? (
          <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
        ) : q.data.data.length === 0 ? (
          <EmptyState title="No transactions yet" description="Splits into this wallet will show here." />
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
                    <th className="w-10 pr-4" aria-label="Details" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-150">
                  {q.data.data.map((t) => {
                    const amount = t.direction === 'in' ? t.amount : -t.amount
                    const incoming = amount > 0
                    return (
                      <tr key={t.id} className="cursor-pointer hover:bg-ink-50" onClick={() => setSelectedTx(t)}>
                        <td className="px-5 py-3.5 font-mono text-xs whitespace-nowrap text-ink-700">{t.reference}</td>
                        <td className="px-3 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className={cn('grid size-7 shrink-0 place-items-center rounded-full', incoming ? 'bg-success-50 text-success-700' : 'bg-brand-50 text-[#33a7f5]')} aria-hidden>
                              {incoming ? <ArrowDownLeft className="size-3.5" /> : <ArrowUpRight className="size-3.5" />}
                            </span>
                            <span className="max-w-[200px] truncate font-medium text-ink-900">{t.title}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3.5"><Badge>{TX_TYPE_LABEL[t.type] ?? t.type}</Badge></td>
                        <td className="px-3 py-3.5 text-xs whitespace-nowrap text-ink-500">{fmtDateTime(t.createdAt)}</td>
                        <td className="px-3 py-3.5"><StatusBadge status={t.status} /></td>
                        <td className={cn('px-3 py-3.5 text-right font-semibold tabular', incoming ? 'text-success-700' : 'text-[#1b77b5]')}>
                          <Money kobo={amount} currency={t.currency} signed />
                        </td>
                        <td className="pr-4 text-right text-ink-400">
                          <ChevronRight className="ml-auto size-4" aria-hidden />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <Pagination
              page={page}
              pages={q.data.pagination.pages}
              total={q.data.pagination.total}
              shown={q.data.data.length}
              onPage={setPage}
              label="activity entries"
            />
          </>
        )}
      </div>

      <TransactionReceiptModal transactionId={selectedTx?.id} onClose={() => setSelectedTx(null)} />
    </Card>
  )
}

function MoveDialog({ open, onOpenChange, w }: { open: boolean; onOpenChange: (o: boolean) => void; w: WalletDetail }) {
  const [amount, setAmount] = useState('')
  const [error, setError] = useState<string>()
  const move = useMoveFromWallet(w.id)
  const salaryAcct = useSalaryAccount()
  const max = w.stats.availableBalance
  const parsedKobo = parseNairaToKobo(amount)
  const acct = salaryAcct.data
  const destLabel = acct?.accountNumber
    ? `${acct.bankName ?? 'Salary Account'} · ${acct.accountNumber}`
    : 'Dedicated Salary Account'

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
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Move to salary account"
      size="sm"
      description="Internal transfer back to your dedicated salary account."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="move-form" loading={move.isPending}>Move money</Button>
        </>
      }
    >
      <form id="move-form" noValidate onSubmit={submit} className="space-y-4">
        <dl className="divide-y divide-ink-150 rounded-xl border border-ink-150 bg-[#fbfbfb] px-3.5 text-xs">
          <div className="flex justify-between gap-3 py-2">
            <dt className="text-ink-500">From wallet</dt>
            <dd className="font-semibold text-ink-900">{w.name} ({formatMoney(max)})</dd>
          </div>
          <div className="flex justify-between gap-3 py-2">
            <dt className="text-ink-500">To destination</dt>
            <dd className="text-right font-semibold text-ink-900">{destLabel}</dd>
          </div>
          <div className="flex justify-between gap-3 py-2">
            <dt className="text-ink-500">Applicable fee</dt>
            <dd className="font-semibold text-success-700">₦0.00</dd>
          </div>
        </dl>
        <MoneyField label="Amount" value={amount} onChange={setAmount} error={error} autoFocus />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="link" onClick={() => setAmount(groupDigits(koboToInput(max)))}>Move everything ({formatMoney(max)})</Button>
          {parsedKobo != null && parsedKobo >= 100 && parsedKobo <= max && (
            <span className="text-xs text-ink-500 tabular">Wallet after: {formatMoney(max - parsedKobo)}</span>
          )}
        </div>
      </form>
    </Dialog>
  )
}

function DeleteWallet({ open, onOpenChange, w }: { open: boolean; onOpenChange: (o: boolean) => void; w: WalletDetail }) {
  const del = useDeleteWallet()
  const navigate = useNavigate()
  const notEmpty = w.balance > 0
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Delete ${w.name}?`}
      description={w.linkedRule ? 'Its split rule will be deleted too. This can’t be undone.' : 'This can’t be undone.'}
      confirmLabel="Delete wallet"
      loading={del.isPending}
      onConfirm={() => {
        if (notEmpty) return
        del.mutate(w.id, {
          onSuccess: () => { toast.success('Wallet deleted'); navigate('/destinations?tab=wallets', { replace: true }) },
          onError: (e) => toast.error(isApiError(e) && e.code === 'WALLET_NOT_EMPTY' ? 'Move the money out of this wallet before deleting it.' : errorMessage(e)),
        })
      }}
    >
      {notEmpty && (
        <Alert tone="warn" title="This wallet still has money">
          Move {formatMoney(w.balance)} to your salary account first, then delete it.
        </Alert>
      )}
    </ConfirmDialog>
  )
}
