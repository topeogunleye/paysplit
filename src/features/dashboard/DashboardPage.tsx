import { lazy, Suspense, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Play,
  Plus,
  ShieldAlert,
  Sparkles,
  Wallet as WalletIcon,
} from 'lucide-react'
import { clearWelcome, hasWelcome } from '@/auth/welcome'
import { useCashFlow, useDashboard, useNotifications, useTransactions, useWallets } from '@/api/hooks'
import type { AppNotification, DashboardSummary, Onboarding, Transaction } from '@/api/types'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, KpiCard } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { Money } from '@/components/ui/Money'
import { SearchInput } from '@/components/ui/SearchInput'
import { Segmented } from '@/components/ui/Segmented'
import { Alert, EmptyState, ErrorState, LoadingBlock, Skeleton } from '@/components/ui/States'
import { SimulateCreditDialog, SIMULATION_ENABLED } from '@/features/account/SimulateCreditDialog'
import { RunNowDialog } from '@/features/rules/RunNowDialog'
import { TransactionReceiptModal } from '@/features/transactions/TransactionReceiptModal'
import { TX_TYPE_LABEL } from '@/features/transactions/labels'
import { WalletFormDialog } from '@/features/wallets/WalletFormDialog'
import { cn } from '@/lib/cn'
import { cleanName, formatDate, formatDateTime } from '@/lib/format'
import { walletPalette } from '@/lib/walletTheme'
import { PartitionDonut } from './PartitionDonut'

const CashFlowChart = lazy(() => import('./CashFlowChart'))

function greetingForHour(date = new Date()) {
  const h = date.getHours()
  if (h < 12) return 'Good Morning'
  if (h < 18) return 'Good Afternoon'
  return 'Good Evening'
}

export default function DashboardPage() {
  const q = useDashboard()
  const navigate = useNavigate()
  const [welcome, setWelcome] = useState(hasWelcome)

  function closeWelcome(to?: string) {
    clearWelcome()
    setWelcome(false)
    if (to) navigate(to)
  }

  return (
    <>
      {q.isPending ? (
        <DashboardSkeleton />
      ) : q.isError ? (
        <Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card>
      ) : (
        <Dashboard d={q.data} />
      )}

      {/* Figma Welcome Radial Modal */}
      <Dialog open={welcome} onOpenChange={(o) => !o && closeWelcome()} title="" size="md">
        <div className="bg-radial-rays -mx-5 -mt-4 px-6 pt-8 pb-6 text-center">
          <div className="mx-auto grid size-16 place-items-center rounded-full bg-gradient-to-b from-[#33a7f5] to-[#0f324a] text-white shadow-lg">
            <Check className="size-8 stroke-[2.5]" aria-hidden />
          </div>
          <h2 className="mt-5 text-2xl font-bold tracking-tight text-ink-900">
            Welcome to PaySplit{q.data?.firstName ? `, ${q.data.firstName}` : ''}!
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-ink-500">
            Your account and security credentials are confirmed. Let&apos;s personalise your profile and set up your salary partitions in under 3 minutes.
          </p>

          <div className="mt-6 grid gap-3 text-left sm:grid-cols-2">
            <div className="rounded-xl border border-ink-150 bg-white p-3.5 shadow-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-ink-100 px-2 py-0.5 text-[11px] font-semibold text-ink-700">
                ★ Step 1
              </span>
              <p className="mt-2 text-sm font-semibold text-ink-900">Profile &amp; Identity Verification</p>
              <p className="mt-0.5 text-xs text-ink-500">Biometric liveness</p>
            </div>
            <div className="rounded-xl border border-ink-150 bg-white p-3.5 shadow-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-ink-100 px-2 py-0.5 text-[11px] font-semibold text-ink-700">
                ★ Step 2
              </span>
              <p className="mt-2 text-sm font-semibold text-ink-900">Setup Checklist</p>
              <p className="mt-0.5 text-xs text-ink-500">Income, vaults &amp; rules</p>
            </div>
          </div>

          <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
            <Button variant="secondary" onClick={() => closeWelcome()}>Go to Dashboard</Button>
            <Button onClick={() => closeWelcome('/kyc')}>Continue to KYC</Button>
          </div>
        </div>
      </Dialog>
    </>
  )
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading dashboard" className="space-y-6">
      <Skeleton className="h-52 rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
      </div>
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  )
}

function Dashboard({ d }: { d: DashboardSummary }) {
  const verified = d.onboarding.kycStatus === 'approved'
  const [hideBalance, setHideBalance] = useState(false)
  const [runOpen, setRunOpen] = useState(false)
  const [simOpen, setSimOpen] = useState(false)
  const [walletOpen, setWalletOpen] = useState(false)
  const [setupOpen, setSetupOpen] = useState(false)
  const canRun = verified && d.salaryAccount.status === 'active' && d.splitAllocation.activeRules > 0
  const [todayLabel] = useState(() =>
    new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date()),
  )

  return (
    <div className="space-y-6">
      {/* Dark Hero Welcome Banner matching Figma Dashboard */}
      <section className="bg-hero-dark relative overflow-hidden rounded-2xl p-6 text-white shadow-lg sm:p-8">
        <div className="grid items-end gap-6 lg:grid-cols-[1fr_auto_1fr]">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">
              {greetingForHour()}, {d.firstName}!
            </h1>
            <p className="mt-1 text-sm text-white/70">{todayLabel}</p>
          </div>

          <NotificationStackCard verified={verified} />

          <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
            {SIMULATION_ENABLED && verified && d.salaryAccount.status === 'active' && (
              <Button variant="darkOutline" size="sm" onClick={() => setSimOpen(true)}>
                <Sparkles className="size-4" aria-hidden /> Simulate salary
              </Button>
            )}
            <Link
              to="/transactions"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/20"
            >
              <Download className="size-4" aria-hidden /> Export
            </Link>
            <Button size="sm" className="h-10 px-4" onClick={() => setWalletOpen(true)}>
              <Plus className="size-4" aria-hidden /> Create Wallet
            </Button>
          </div>
        </div>
      </section>

      {/* Complete Onboarding Banner + Setup Checklist Dialog */}
      {(!verified || !d.onboarding.setupChecklist.completed) && (
        <OnboardingBanner onboarding={d.onboarding} onOpenChecklist={() => setSetupOpen(true)} />
      )}

      {verified && d.salaryAccount.actionRequired === 'add_bvn_or_nin' && (
        <Alert tone="warn" title="One more step for your salary account" action={<Link className="text-sm font-semibold underline" to="/account">Add BVN or NIN</Link>}>
          Our banking partner needs a BVN or NIN to issue your salary account.
        </Alert>
      )}

      {/* Summary Row: Salary Account Balance + 3 pale-blue KPI Cards */}
      <section aria-label="Summary" className="grid gap-4 lg:grid-cols-[1.2fr_1fr_1fr_1fr]">
        <div className="flex flex-col justify-between rounded-2xl border border-ink-150 bg-white p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-ink-600">Salary Account Balance</h2>
            <button
              type="button"
              onClick={() => setHideBalance((v) => !v)}
              aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
              className="grid size-8 place-items-center rounded-lg text-ink-500 hover:bg-ink-100"
            >
              {hideBalance ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            </button>
          </div>
          <div className="mt-3">
            <p className="text-3xl font-bold tracking-tight text-ink-900 tabular">
              {hideBalance ? '••••••••' : <Money kobo={d.salaryAccount.balance} currency={d.salaryAccount.currency} />}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-500">
              <span>
                {d.salaryAccount.maskedAccountNumber ?? (d.salaryAccount.accountNumber ? `******${d.salaryAccount.accountNumber.slice(-4)}` : 'Not issued yet')}
                {' '}{d.salaryAccount.accountName}
              </span>
              <Link to="/account" className="font-semibold text-[#1b77b5] hover:text-[#1f6493] hover:underline">
                View Account Details
              </Link>
            </div>
          </div>
        </div>

        <KpiCard
          to="/rules"
          label="Split Allocation"
          value={<Money kobo={d.splitAllocation.amount} />}
          sub={`${d.splitAllocation.activeRules} Split running`}
          action={<span className="font-semibold text-success-700">↑ {d.splitAllocation.percentOfSalary}% of Salary</span>}
        />

        <KpiCard
          to="/destinations?tab=wallets"
          label="Total in Wallets"
          value={<Money kobo={d.wallets.total} />}
          sub="Active wallets"
          action={<span className="font-semibold text-ink-700">{d.wallets.withTargetCount} Target wallets</span>}
        />

        <KpiCard
          to="/settings?tab=salary"
          label="Expected Next Split Run"
          value={d.nextSplitRun.date ? formatDate(d.nextSplitRun.date) : 'Not set'}
          sub="Fund Status:"
          action={
            <StatusBadge status={d.nextSplitRun.fundStatus === 'available' ? 'available' : 'unavailable'} />
          }
        />
      </section>

      {/* Main Content 2-Column Grid */}
      <div className="grid gap-6 xl:grid-cols-[1.65fr_1fr]">
        <CashFlowCard />
        <PartitionCard d={d} canRun={canRun} onRun={() => setRunOpen(true)} />
        <RecentActivityCard />
        <WalletsPreviewCard onCreate={() => setWalletOpen(true)} />
      </div>

      <RunNowDialog open={runOpen} onOpenChange={setRunOpen} balance={d.salaryAccount.balance} />
      {SIMULATION_ENABLED && <SimulateCreditDialog open={simOpen} onOpenChange={setSimOpen} defaultAmount={d.income?.monthlyAmount} />}
      <WalletFormDialog open={walletOpen} onOpenChange={setWalletOpen} />
      <SetupChecklistDialog open={setupOpen} onOpenChange={setSetupOpen} onboarding={d.onboarding} />
    </div>
  )
}

function NotificationStackCard({ verified }: { verified: boolean }) {
  const q = useNotifications({ limit: 5 })
  const [idx, setIdx] = useState(0)
  const items: AppNotification[] = q.data?.data ?? []
  const current = items[idx]

  return (
    <div className="relative mx-auto w-full max-w-xs">
      <div aria-hidden className="absolute inset-x-4 -bottom-2 h-8 rotate-[2deg] rounded-2xl border border-white/10 bg-white/5" />
      <div aria-hidden className="absolute inset-x-2 -bottom-1 h-8 -rotate-[1.5deg] rounded-2xl border border-white/15 bg-white/10" />
      <div className="relative rounded-2xl border border-white/15 bg-gradient-to-br from-[#06090e] via-[#0b1826] to-[#113753] p-4 shadow-xl">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-white/80">
            <Bell className="size-3.5" aria-hidden /> Notification
          </span>
          <Link to="/notifications" className="inline-flex items-center gap-0.5 font-semibold text-[#5cb9f7] hover:text-white hover:underline">
            View <ChevronRight className="size-3.5" aria-hidden />
          </Link>
        </div>
        <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm leading-snug text-white/95">
          {current
            ? current.body
            : verified
              ? 'Your salary splits are ready. Notifications for split runs and transfers appear here.'
              : 'Welcome to Paysplit! Your next step is to complete identity verification.'}
        </p>
        {items.length > 1 && (
          <div className="mt-2 flex justify-center gap-0.5" aria-label="Notification slides">
            {items.slice(0, 4).map((n, i) => (
              <button
                key={n.id}
                type="button"
                onClick={() => setIdx(i)}
                aria-label={`Show notification ${i + 1}`}
                className="grid size-6 place-items-center rounded-full"
              >
                <span
                  aria-hidden
                  className={cn('h-1.5 rounded-full transition-all', i === idx ? 'w-5 bg-[#33a7f5]' : 'w-2 bg-white/35 hover:bg-white/55')}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function OnboardingBanner({ onboarding, onOpenChecklist }: { onboarding: Onboarding; onOpenChecklist: () => void }) {
  const verified = onboarding.kycStatus === 'approved'
  const ctaLabel = !verified ? 'Complete Onboarding' : 'Finish Setup'
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#dceafa] bg-white px-5 py-4 shadow-[var(--shadow-card)]" role="status">
      <div className="flex items-center gap-3.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-[#33a7f5]" aria-hidden>
          <ShieldAlert className="size-5" />
        </span>
        <div>
          <p className="text-sm font-semibold text-ink-900">Complete Onboarding</p>
          <p className="text-xs text-ink-500">
            {!verified
              ? 'Verify your account to unlock splitting and get a dedicated account number.'
              : 'Add your monthly salary, wallet, beneficiary, and first split rule to automate payday.'}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" onClick={onOpenChecklist}>
          Checklist ({onboarding.progress.percent}%)
        </Button>
        <Link
          to={!verified ? '/kyc' : '/settings?tab=salary'}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#1b77b5] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1f6493]"
        >
          {ctaLabel} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  )
}

function CashFlowCard() {
  const q = useCashFlow()
  const mom = q.data?.monthOverMonth
  return (
    <Card>
      <CardHeader
        title="Salary Allocation & Split Cash Flow"
        action={
          <div className="flex flex-wrap items-center gap-3 text-xs text-ink-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#33a7f5]" aria-hidden /> Wallets
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-ink-900" aria-hidden /> Beneficiaries
            </span>
          </div>
        }
      />
      <div className="px-5 pt-2 pb-5">
        <div className="mb-3 flex flex-wrap items-baseline gap-2.5">
          <span className="text-2xl font-bold tracking-tight text-ink-900 tabular">
            {q.data ? <Money kobo={q.data.totals.inflow} /> : '—'}
          </span>
          {mom?.changePercent != null && (
            <span className={cn('text-xs font-semibold', mom.changePercent >= 0 ? 'text-success-700' : 'text-danger-600')}>
              {mom.changePercent >= 0 ? '+' : ''}{mom.changePercent}% from last month
            </span>
          )}
        </div>
        {q.isPending ? (
          <Skeleton className="h-64" />
        ) : q.isError ? (
          <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
        ) : q.data.totals.inflow === 0 && q.data.totals.toWallets === 0 && q.data.totals.toBeneficiaries === 0 ? (
          <EmptyState title="No cash flow yet" description="Once your first salary arrives you’ll see how it was split each month." />
        ) : (
          <Suspense fallback={<Skeleton className="h-64" />}>
            <CashFlowChart data={q.data} />
          </Suspense>
        )}
      </div>
    </Card>
  )
}

function PartitionCard({ d, canRun, onRun }: { d: DashboardSummary; canRun: boolean; onRun: () => void }) {
  const p = d.partition
  return (
    <Card className="flex flex-col justify-between">
      <CardHeader
        title="Salary Partition"
        action={
          <Link to="/rules" className="inline-flex items-center gap-0.5 text-sm font-semibold text-[#1b77b5] hover:text-[#1f6493] hover:underline">
            See rules <ChevronRight className="size-4" aria-hidden />
          </Link>
        }
      />
      <div className="p-5">
        {p.baselineSalary == null ? (
          <EmptyState
            title="No salary set yet"
            description="Tell us your monthly salary and payday so we can plan your split."
            action={
              <Link to="/settings?tab=salary" className="inline-flex h-10 items-center rounded-xl bg-[#1b77b5] px-4 text-sm font-semibold text-white hover:bg-[#1f6493]">
                Add salary details
              </Link>
            }
          />
        ) : (
          <>
            <PartitionDonut
              baseline={p.baselineSalary}
              toWallets={p.toWallets}
              toBeneficiaries={p.toBeneficiaries}
              remaining={p.remaining}
              remainingPercent={p.remainingPercent}
            />
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-ink-150 pt-4">
              <Link to="/destinations?tab=wallets" className="group flex items-center justify-between rounded-xl p-2 hover:bg-ink-50">
                <div>
                  <p className="text-sm font-bold text-ink-900 tabular"><Money kobo={p.toWallets} /></p>
                  <p className="text-xs text-ink-500">Wallets</p>
                </div>
                <ChevronRight className="size-4 text-ink-400 group-hover:text-ink-900" aria-hidden />
              </Link>
              <Link to="/destinations?tab=beneficiaries" className="group flex items-center justify-between rounded-xl p-2 hover:bg-ink-50">
                <div>
                  <p className="text-sm font-bold text-ink-900 tabular"><Money kobo={p.toBeneficiaries} /></p>
                  <p className="text-xs text-ink-500">Beneficiaries</p>
                </div>
                <ChevronRight className="size-4 text-ink-400 group-hover:text-ink-900" aria-hidden />
              </Link>
            </div>
            <div className="mt-4">
              <Button block size="sm" onClick={onRun} disabled={!canRun} title={canRun ? undefined : 'Available once verified with active rules'}>
                <Play className="size-4" aria-hidden /> Run split now
              </Button>
            </div>
          </>
        )}
      </div>
    </Card>
  )
}

function RecentActivityCard() {
  const [filter, setFilter] = useState<'all' | 'wallet' | 'beneficiary'>('all')
  const [search, setSearch] = useState('')
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null)
  const q = useTransactions({ type: filter, search: search.trim() || undefined, limit: 5 })

  return (
    <Card className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
        <h2 className="text-base font-semibold text-ink-900">Recent Activity &amp; Splits</h2>
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput label="Search recent activity" placeholder="Search" value={search} onChange={setSearch} />
          <Segmented
            label="Filter recent activity"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All Transactions' },
              { value: 'wallet', label: 'Wallets' },
              { value: 'beneficiary', label: 'Beneficiaries' },
            ]}
          />
        </div>
      </div>

      <div className="mt-4 flex-1 overflow-x-auto">
        {q.isPending ? (
          <LoadingBlock rows={4} label="Loading recent activity" />
        ) : q.isError ? (
          <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
        ) : q.data.data.length === 0 ? (
          <EmptyState title="No activity yet" description="Activities will be displayed here once salary arrives." />
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-y border-ink-150 bg-[#fbfbfb] text-xs font-medium text-ink-500">
              <tr>
                <th className="px-5 py-3 font-medium">Destination / Rule</th>
                <th className="px-3 py-3 font-medium">Category</th>
                <th className="px-3 py-3 font-medium">Date</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3 text-right font-medium">Amount</th>
                <th className="w-10 pr-4" aria-label="Details" />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-150">
              {q.data.data.map((t) => {
                const incoming = t.signedAmount > 0
                return (
                  <tr
                    key={t.id}
                    className="cursor-pointer transition-colors hover:bg-ink-50"
                    onClick={() => setSelectedTx(t)}
                  >
                    <td className="px-5 py-3.5 font-medium text-ink-900">
                      <span className="block max-w-[210px] truncate">{cleanName(t.title)}</span>
                    </td>
                    <td className="px-3 py-3.5">
                      <Badge>{TX_TYPE_LABEL[t.type] ?? t.type}</Badge>
                    </td>
                    <td className="px-3 py-3.5 text-xs whitespace-nowrap text-ink-500">{formatDateTime(t.createdAt)}</td>
                    <td className="px-3 py-3.5"><StatusBadge status={t.status} /></td>
                    <td className={cn('px-3 py-3.5 text-right font-semibold tabular', incoming ? 'text-success-700' : t.type === 'wallet' ? 'text-[#1b77b5]' : 'text-danger-600')}>
                      <Money kobo={t.signedAmount} currency={t.currency} signed />
                    </td>
                    <td className="pr-4 text-right text-ink-400">
                      <button
                        type="button"
                        aria-label={`View details for ${cleanName(t.title)}`}
                        onClick={(e) => { e.stopPropagation(); setSelectedTx(t) }}
                        className="grid size-8 place-items-center rounded-lg hover:bg-ink-100"
                      >
                        <ChevronRight className="size-4" aria-hidden />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-ink-150 px-5 py-3.5 text-xs text-ink-500">
        <span>
          {q.data ? `Showing ${q.data.data.length} of ${q.data.pagination.total} activity entries` : ''}
        </span>
        <Link to="/transactions" className="inline-flex items-center gap-1 font-semibold text-[#1b77b5] hover:text-[#1f6493] hover:underline">
          View Full Ledger <ChevronRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      <TransactionReceiptModal transactionId={selectedTx?.id} onClose={() => setSelectedTx(null)} />
    </Card>
  )
}

function WalletsPreviewCard({ onCreate }: { onCreate: () => void }) {
  const q = useWallets()
  const wallets = q.data ?? []

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Wallets"
        action={
          <Link to="/destinations?tab=wallets" aria-label="View all wallets" className="grid size-8 place-items-center rounded-lg text-ink-500 hover:bg-ink-100">
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        }
      />
      <div className="flex-1 p-5">
        {q.isPending ? (
          <LoadingBlock rows={3} />
        ) : q.isError ? (
          <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
        ) : wallets.length === 0 ? (
          <EmptyState
            icon={<WalletIcon className="size-6" />}
            title="No wallet yet"
            description="You have no wallet to display yet. Create a wallet."
            action={<Button size="sm" onClick={onCreate}>Create Wallet</Button>}
          />
        ) : (
          <ul className="space-y-3">
            {wallets.slice(0, 4).map((w) => {
              const p = walletPalette(w.accentColor, w.accentHex)
              return (
                <li key={w.id}>
                  <Link
                    to={`/wallets/${w.id}`}
                    className={cn('flex items-center gap-3 rounded-2xl border p-3.5 transition-shadow hover:shadow-xs', p.bg, p.border)}
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl text-white" style={{ background: p.iconBg }} aria-hidden>
                      <WalletIcon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink-900">{w.name}</span>
                      <span className="block truncate text-xs text-ink-500">{w.category.name}</span>
                    </span>
                    <span className="text-sm font-bold text-ink-900 tabular">
                      <Money kobo={w.balance} currency={w.currency} />
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Card>
  )
}

function SetupChecklistDialog({
  open,
  onOpenChange,
  onboarding,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  onboarding: Onboarding
}) {
  const c = onboarding.setupChecklist
  const verified = onboarding.kycStatus === 'approved'
  const items = [
    { done: onboarding.emailVerified && onboarding.passwordSet, title: 'Signup Account', desc: 'Create your PaySplit account', to: '/kyc' },
    { done: verified, title: 'Complete KYC', desc: 'Verify using a government-issued ID and selfie', to: '/kyc' },
    { done: c.salaryDateSet, title: 'Salary Income Source', desc: 'Add your monthly salary & expected payday', to: '/settings?tab=salary' },
    { done: c.hasWallet, title: 'Create First Wallet', desc: 'Open a savings pot with optional target', to: '/destinations?tab=wallets&new=1' },
    { done: c.hasBeneficiary, title: 'Add Beneficiary', desc: 'Save a bank recipient for recurring transfers', to: '/destinations?tab=beneficiaries&new=1' },
    { done: c.hasSplitRule, title: 'Create First Split Rule', desc: 'Automate your salary distribution', to: '/rules?new=1' },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Complete your account setup" description={`Progress: ${onboarding.progress.percent}%`}>
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.title} className="flex items-center justify-between gap-3 rounded-xl border border-ink-150 p-3.5">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink-900">{item.title}</p>
              <p className="text-xs text-ink-500">{item.desc}</p>
            </div>
            {item.done ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2.5 py-1 text-xs font-semibold text-success-700">
                <CheckCircle2 className="size-3.5" aria-hidden /> Done
              </span>
            ) : (
              <Link
                to={item.to}
                onClick={() => onOpenChange(false)}
                className="inline-flex h-8 items-center rounded-lg bg-[#1b77b5] px-3 text-xs font-semibold text-white hover:bg-[#1f6493]"
              >
                Start
              </Link>
            )}
          </li>
        ))}
      </ul>
    </Dialog>
  )
}
