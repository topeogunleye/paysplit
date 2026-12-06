import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Plus, Wallet as WalletIcon } from 'lucide-react'
import { useWalletActivity, useWallets } from '@/api/hooks'
import type { Transaction, Wallet } from '@/api/types'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Money } from '@/components/ui/Money'
import { Pagination } from '@/components/ui/Pagination'
import { Progress } from '@/components/ui/Progress'
import { SearchInput } from '@/components/ui/SearchInput'
import { Segmented } from '@/components/ui/Segmented'
import { EmptyState, ErrorState, LoadingBlock, Skeleton } from '@/components/ui/States'
import { TransactionReceiptModal } from '@/features/transactions/TransactionReceiptModal'
import { TX_TYPE_LABEL } from '@/features/transactions/labels'
import { cn } from '@/lib/cn'
import { cleanName, formatDate, formatDateTime } from '@/lib/format'
import { useDebounced } from '@/lib/useDebounced'
import { walletPalette } from '@/lib/walletTheme'
import DestinationsPage from '@/features/destinations/DestinationsPage'
import { WalletFormDialog } from './WalletFormDialog'

export default function WalletsPage() {
  return <DestinationsPage defaultTab="wallets" />
}

export function WalletsSection() {
  const [params, setParams] = useSearchParams()
  const q = useWallets()
  const creating = params.get('new') === '1' || params.get('new') === 'wallet'

  function closeDialog() {
    const next = new URLSearchParams(params)
    next.delete('new')
    setParams(next, { replace: true })
  }

  return (
    <>
      {q.isPending ? (
        <div role="status" aria-label="Loading wallets" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}
        </div>
      ) : q.isError ? (
        <Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card>
      ) : q.data.length === 0 ? (
        <Card>
          <EmptyState
            icon={<WalletIcon className="size-6" />}
            title="No wallets yet"
            description="Create a wallet for savings, rent, school fees or anything you’re working towards."
            action={
              <Button onClick={() => setParams({ tab: 'wallets', new: '1' })}>
                <Plus className="size-4" aria-hidden /> Create Wallet
              </Button>
            }
          />
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {q.data.map((w) => <li key={w.id}><WalletCard w={w} /></li>)}
        </ul>
      )}

      <AllWalletActivity />
      <WalletFormDialog open={creating} onOpenChange={(o) => !o && closeDialog()} />
    </>
  )
}

export function WalletCard({ w }: { w: Wallet }) {
  const palette = walletPalette(w.accentColor, w.accentHex)
  return (
    <Link to={`/wallets/${w.id}`} className="group block h-full">
      <div className={cn('flex h-full flex-col justify-between rounded-2xl border p-5 transition-shadow group-hover:shadow-md', palette.bg, palette.border)}>
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl text-white" style={{ background: palette.iconBg }} aria-hidden>
                <WalletIcon className="size-5" />
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-ink-900 group-hover:underline">{w.name}</h2>
                <p className="text-xs text-ink-500">{w.category.name}</p>
              </div>
            </div>
            <p className="text-lg font-bold tracking-tight text-ink-900 tabular">
              <Money kobo={w.balance} currency={w.currency} />
            </p>
          </div>

          {w.targetAmount != null ? (
            <div className="mt-5">
              <div className="mb-1.5 flex items-center justify-between text-xs text-ink-600">
                <span>Target: <strong className="text-ink-900"><Money kobo={w.targetAmount} /></strong></span>
                <span className="font-semibold text-ink-900 tabular">{w.progressPercent ?? 0}%</span>
              </div>
              <Progress value={w.progressPercent ?? 0} label={`${w.name} progress towards target`} color={palette.bar} showThumb />
            </div>
          ) : (
            <p className="mt-5 text-xs text-ink-500">No target set</p>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-black/5 pt-3 text-xs">
          <span className="text-ink-500">Created: {formatDate(w.createdAt)}</span>
          <span className="font-semibold text-[#1f6493] group-hover:underline">View wallet →</span>
        </div>
      </div>
    </Link>
  )
}

function AllWalletActivity() {
  const [direction, setDirection] = useState<'all' | 'in' | 'out'>('all')
  const [search, setSearch] = useState('')
  const debounced = useDebounced(search)
  const [page, setPage] = useState(1)
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null)
  const q = useWalletActivity({ direction, search: debounced || undefined, page, limit: 10 })

  return (
    <Card className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
        <h2 className="text-base font-semibold text-ink-900">All Wallet Activity</h2>
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput label="Search wallet activity" placeholder="Search" value={search} onChange={(v) => { setSearch(v); setPage(1) }} />
          <Segmented
            label="Filter wallet activity"
            value={direction}
            onChange={(v) => { setDirection(v); setPage(1) }}
            options={[
              { value: 'all', label: 'All' },
              { value: 'in', label: 'Money in' },
              { value: 'out', label: 'Money out' },
            ]}
          />
        </div>
      </div>

      <div className="mt-4">
        {q.isPending ? (
          <LoadingBlock label="Loading wallet activity" />
        ) : q.isError ? (
          <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
        ) : q.data.data.length === 0 ? (
          <EmptyState title="No wallet activity" description="Money split into or moved out of your wallets appears here." />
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
                            <span className="max-w-[200px] truncate font-medium text-ink-900">{cleanName(t.title)}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3.5"><Badge>{TX_TYPE_LABEL[t.type] ?? t.type}</Badge></td>
                        <td className="px-3 py-3.5 text-xs whitespace-nowrap text-ink-500">{formatDateTime(t.createdAt)}</td>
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
