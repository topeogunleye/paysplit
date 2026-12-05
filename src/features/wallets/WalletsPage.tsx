import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Plus, Target, Wallet as WalletIcon } from 'lucide-react'
import { useWalletActivity, useWallets } from '@/api/hooks'
import type { Wallet } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { Money } from '@/components/ui/Money'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { Progress } from '@/components/ui/Progress'
import { Segmented } from '@/components/ui/Segmented'
import { EmptyState, ErrorState, LoadingBlock, Skeleton } from '@/components/ui/States'
import { TxList } from '@/features/transactions/TxList'
import { WalletFormDialog } from './WalletFormDialog'

export default function WalletsPage() {
  const [params, setParams] = useSearchParams()
  const q = useWallets()
  const creating = params.get('new') === '1'
  const total = q.data?.reduce((s, w) => s + w.balance, 0) ?? 0

  return (
    <>
      <PageHeader title="Wallets" description="Goal-based pots your split rules fill automatically."
        actions={<Button onClick={() => setParams({ new: '1' })}><Plus className="size-4" aria-hidden /> New wallet</Button>} />

      {q.isPending ? (
        <div role="status" aria-label="Loading wallets" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}
        </div>
      ) : q.isError ? <Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card>
        : q.data.length === 0 ? (
          <Card><EmptyState icon={<WalletIcon className="size-6" />} title="No wallets yet"
            description="Create a wallet for savings, rent, school fees or anything you’re working towards."
            action={<Button onClick={() => setParams({ new: '1' })}><Plus className="size-4" aria-hidden /> Create a wallet</Button>} /></Card>
        ) : (
          <>
            <p className="mb-4 text-sm text-ink-600">Total across {q.data.length} wallet{q.data.length > 1 ? 's' : ''}: <Money kobo={total} className="font-semibold text-ink-900" /></p>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {q.data.map((w) => <li key={w.id}><WalletCard w={w} /></li>)}
            </ul>
          </>
        )}

      <AllActivity />
      <WalletFormDialog open={creating} onOpenChange={(o) => !o && setParams({}, { replace: true })} />
    </>
  )
}

export function WalletCard({ w }: { w: Wallet }) {
  return (
    <Link to={`/wallets/${w.id}`} className="group block h-full">
      <Card className="h-full overflow-hidden transition-shadow group-hover:shadow-md">
        <div className="h-1.5" style={{ background: w.accentHex }} aria-hidden />
        <div className="p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="truncate font-semibold text-ink-900 group-hover:underline">{w.name}</h2>
              <p className="text-xs text-ink-500">{w.category.name}</p>
            </div>
            <span className="grid size-9 place-items-center rounded-lg text-white" style={{ background: w.accentHex }} aria-hidden>
              <WalletIcon className="size-4" />
            </span>
          </div>
          <p className="mt-4 text-2xl font-semibold"><Money kobo={w.balance} currency={w.currency} /></p>
          {w.targetAmount != null ? (
            <div className="mt-3">
              <div className="mb-1 flex justify-between text-xs text-ink-500">
                <span className="flex items-center gap-1"><Target className="size-3.5" aria-hidden /> Target <Money kobo={w.targetAmount} /></span>
                <span>{w.progressPercent ?? 0}%</span>
              </div>
              <Progress value={w.progressPercent ?? 0} label={`${w.name} progress towards target`} color={w.accentHex} />
            </div>
          ) : <p className="mt-3 text-xs text-ink-500">No target set</p>}
        </div>
      </Card>
    </Link>
  )
}

function AllActivity() {
  const [direction, setDirection] = useState<'all' | 'in' | 'out'>('all')
  const [page, setPage] = useState(1)
  const q = useWalletActivity({ direction, page, limit: 10 })
  return (
    <Card className="mt-8">
      <CardHeader title="All wallet activity"
        action={<Segmented label="Filter wallet activity" value={direction} onChange={(v) => { setDirection(v); setPage(1) }}
          options={[{ value: 'all', label: 'All' }, { value: 'in', label: 'Money in' }, { value: 'out', label: 'Money out' }]} />} />
      <div className="mt-3">
        {q.isPending ? <LoadingBlock label="Loading wallet activity" />
          : q.isError ? <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
          : q.data.data.length === 0 ? <EmptyState title="No wallet activity" description="Money split into or moved out of your wallets appears here." />
          : <>
              <TxList items={q.data.data} signed="wallet" />
              <Pagination page={page} pages={q.data.pagination.pages} total={q.data.pagination.total} onPage={setPage} label="movements" />
            </>}
      </div>
    </Card>
  )
}
