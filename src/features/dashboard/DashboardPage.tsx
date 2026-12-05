import { lazy, Suspense, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ArrowRight, CalendarClock, Check, Copy, Play, ShieldAlert, Split, Wallet, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { useCashFlow, useDashboard, useTransactions } from '@/api/hooks'
import type { DashboardSummary, Onboarding } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { Money } from '@/components/ui/Money'
import { Progress } from '@/components/ui/Progress'
import { Alert, EmptyState, ErrorState, LoadingBlock, Skeleton } from '@/components/ui/States'
import { cn } from '@/lib/cn'
import { daysUntil, formatDate } from '@/lib/format'
import { SimulateCreditDialog, SIMULATION_ENABLED } from '@/features/account/SimulateCreditDialog'
import { RunNowDialog } from '@/features/rules/RunNowDialog'
import { TxList } from '@/features/transactions/TxList'

const CashFlowChart = lazy(() => import('./CashFlowChart'))

export default function DashboardPage() {
  const q = useDashboard()
  const location = useLocation()
  const navigate = useNavigate()
  const [welcome, setWelcome] = useState(!!(location.state as { welcome?: boolean } | null)?.welcome)

  function closeWelcome(to?: string) {
    setWelcome(false)
    navigate(to ?? '.', { replace: !to, state: null })
  }

  return (
    <>
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
          {q.data ? `Hello, ${q.data.firstName}` : 'Dashboard'}
        </h1>
        <p className="mt-1 text-sm text-ink-500">Here’s where your salary is going this month.</p>
      </header>

      {q.isPending ? <DashboardSkeleton />
        : q.isError ? <Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card>
        : <Dashboard d={q.data} />}

      <Dialog open={welcome} onOpenChange={(o) => !o && closeWelcome()} title="Welcome to PaySplit 🎉" size="sm"
        description="Your account is ready. Verify your identity to get your salary account and start splitting."
        footer={<>
          <Button variant="secondary" onClick={() => closeWelcome()}>Go to dashboard</Button>
          <Button onClick={() => closeWelcome('/kyc')}>Continue to KYC</Button>
        </>}
      />
    </>
  )
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading dashboard" className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
      </div>
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  )
}

function Dashboard({ d }: { d: DashboardSummary }) {
  const verified = d.onboarding.kycStatus === 'approved'
  const [runOpen, setRunOpen] = useState(false)
  const [simOpen, setSimOpen] = useState(false)
  const canRun = verified && d.salaryAccount.status === 'active' && d.splitAllocation.activeRules > 0

  return (
    <div className="space-y-6">
      {!verified && <VerificationBanner onboarding={d.onboarding} />}
      {verified && d.salaryAccount.actionRequired === 'add_bvn_or_nin' && (
        <Alert tone="warn" title="One more step for your salary account" action={<Link className="text-sm font-semibold underline" to="/account">Add BVN or NIN</Link>}>
          Our banking partner needs a BVN or NIN to issue your salary account.
        </Alert>
      )}
      {!d.onboarding.setupChecklist.completed && <SetupChecklist onboarding={d.onboarding} />}

      <section aria-label="Summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Salary account balance" icon={<Wallet className="size-5" />}
          value={<Money kobo={d.salaryAccount.balance} currency={d.salaryAccount.currency} />}
          foot={d.salaryAccount.status === 'active'
            ? <AccountNumber bank={d.salaryAccount.bankName} number={d.salaryAccount.accountNumber} />
            : <Link to="/account" className="text-brand-700 hover:underline">{d.salaryAccount.status === 'not_issued' ? 'Issued after verification' : 'Account being set up'}</Link>} />
        <Stat label="Split allocation" icon={<Split className="size-5" />}
          value={<Money kobo={d.splitAllocation.amount} />}
          foot={<>{d.splitAllocation.activeRules} active rule{d.splitAllocation.activeRules === 1 ? '' : 's'} · {d.splitAllocation.percentOfSalary}% of salary</>} />
        <Stat label="Wallets total" icon={<Zap className="size-5" />}
          value={<Money kobo={d.wallets.total} />}
          foot={<>{d.wallets.activeCount} wallet{d.wallets.activeCount === 1 ? '' : 's'} · {d.wallets.withTargetCount} with a target</>} />
        <NextSplit d={d} />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card>
          <CardHeader title="This month’s split" description={d.partition.baselineSalary != null ? <>Based on your expected salary of <Money kobo={d.partition.baselineSalary} /></> : 'Add your salary to see how it will be split.'}
            action={<div className="flex gap-2">
              {SIMULATION_ENABLED && verified && d.salaryAccount.status === 'active' && (
                <Button variant="secondary" size="sm" onClick={() => setSimOpen(true)}>Simulate salary</Button>
              )}
              <Button size="sm" onClick={() => setRunOpen(true)} disabled={!canRun}
                title={canRun ? undefined : 'Available once you’re verified and have an active rule'}>
                <Play className="size-4" aria-hidden /> Run now
              </Button>
            </div>} />
          <div className="p-5">
            <Partition d={d} />
          </div>
        </Card>
        <RecentActivity />
      </div>

      <CashFlowCard />

      <RunNowDialog open={runOpen} onOpenChange={setRunOpen} balance={d.salaryAccount.balance} />
      {SIMULATION_ENABLED && <SimulateCreditDialog open={simOpen} onOpenChange={setSimOpen} defaultAmount={d.income?.monthlyAmount} />}
    </div>
  )
}

function Stat({ label, value, foot, icon }: { label: string; value: React.ReactNode; foot?: React.ReactNode; icon: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-ink-600">{label}</h2>
        <span className="grid size-9 place-items-center rounded-lg bg-brand-50 text-brand-700" aria-hidden>{icon}</span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight">{value}</p>
      {foot && <div className="mt-1 text-xs text-ink-500">{foot}</div>}
    </Card>
  )
}

function AccountNumber({ bank, number }: { bank: string | null; number: string | null }) {
  const [copied, setCopied] = useState(false)
  if (!number) return null
  return (
    <span className="flex items-center gap-1">
      {bank} · <span className="tabular">{number}</span>
      <button type="button" className="grid size-6 place-items-center rounded hover:bg-ink-100" aria-label="Copy account number"
        onClick={async () => {
          try { await navigator.clipboard.writeText(number); setCopied(true); toast.success('Account number copied'); setTimeout(() => setCopied(false), 2000) }
          catch { toast.error('Couldn’t copy. Select the number and copy it manually.') }
        }}>
        {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      </button>
    </span>
  )
}

/** Expected date is an estimate — never imply a split happened just because the date passed (FR-08). */
function NextSplit({ d }: { d: DashboardSummary }) {
  const date = d.nextSplitRun.date
  const days = date ? daysUntil(date) : null
  return (
    <Stat label="Next split" icon={<CalendarClock className="size-5" />}
      value={date ? formatDate(date) : 'Not scheduled'}
      foot={!date ? <Link to="/settings?tab=salary" className="text-brand-700 hover:underline">Set your payday</Link>
        : days != null && days < 0 ? 'Salary awaited — split runs when it arrives'
        : <>{days === 0 ? 'Expected today' : `In ${days} day${days === 1 ? '' : 's'}`} · runs when salary arrives</>} />
  )
}

function Partition({ d }: { d: DashboardSummary }) {
  const p = d.partition
  const base = p.baselineSalary
  if (base == null) {
    return <EmptyState title="No salary set yet" description="Tell us your monthly salary and payday so we can plan your split." action={<Link to="/settings?tab=salary" className="inline-flex h-11 items-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white">Add salary details</Link>} />
  }
  const pct = (v: number) => (base > 0 ? (v / base) * 100 : 0)
  const rows = [
    { label: 'To wallets', value: p.toWallets, color: 'bg-info-700' },
    { label: 'To beneficiaries', value: p.toBeneficiaries, color: 'bg-amber-500' },
    { label: 'Stays in salary account', value: p.remaining, color: 'bg-ink-300' },
  ]
  return (
    <>
      <div className="flex h-4 overflow-hidden rounded-full bg-ink-200" aria-hidden>
        {rows.map((r) => <span key={r.label} className={cn('h-full', r.color)} style={{ width: `${pct(r.value)}%` }} />)}
      </div>
      <dl className="mt-5 grid gap-4 sm:grid-cols-3">
        {rows.map((r) => (
          <div key={r.label}>
            <dt className="flex items-center gap-2 text-sm text-ink-600"><span className={cn('size-2.5 rounded-full', r.color)} aria-hidden />{r.label}</dt>
            <dd className="mt-1 text-lg font-semibold"><Money kobo={r.value} /> <span className="text-sm font-normal text-ink-500">{pct(r.value).toFixed(1)}%</span></dd>
          </div>
        ))}
      </dl>
      <Link to="/rules" className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
        Manage split rules <ArrowRight className="size-4" aria-hidden />
      </Link>
    </>
  )
}

function RecentActivity() {
  const q = useTransactions({ limit: 5 })
  return (
    <Card className="flex flex-col">
      <CardHeader title="Recent activity" action={<Link to="/transactions" className="text-sm font-semibold text-brand-700 hover:underline">View all</Link>} />
      <div className="mt-2 flex-1">
        {q.isPending ? <LoadingBlock rows={4} label="Loading recent activity" />
          : q.isError ? <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
          : q.data.data.length === 0 ? <EmptyState title="No activity yet" description="Salary payments and splits will show up here." />
          : <TxList items={q.data.data} />}
      </div>
    </Card>
  )
}

function CashFlowCard() {
  const q = useCashFlow()
  const mom = q.data?.monthOverMonth
  return (
    <Card>
      <CardHeader title="Salary allocation & split cash flow" description="Last 9 months"
        action={mom?.changePercent != null && (
          <span className={cn('text-sm font-medium', mom.changePercent >= 0 ? 'text-brand-700' : 'text-danger-700')}>
            {mom.changePercent >= 0 ? '▲' : '▼'} {Math.abs(mom.changePercent)}% vs last month
          </span>
        )} />
      <div className="p-5">
        {q.isPending ? <Skeleton className="h-64" />
          : q.isError ? <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
          : q.data.totals.inflow === 0 && q.data.totals.toWallets === 0
            ? <EmptyState title="No cash flow yet" description="Once your first salary arrives you’ll see how it was split each month." />
            : <Suspense fallback={<Skeleton className="h-64" />}><CashFlowChart data={q.data} /></Suspense>}
      </div>
    </Card>
  )
}

function VerificationBanner({ onboarding }: { onboarding: Onboarding }) {
  const status = onboarding.kycStatus
  const msg: Record<string, [string, string]> = {
    not_started: ['Verify your identity to start splitting', 'You can set up wallets and rules now. Money only moves after verification.'],
    in_progress: ['Finish verifying your identity', 'You’re part way through. Pick up where you left off.'],
    pending_review: ['Verification under review', 'We’ll notify you as soon as it’s done. Money moves after approval.'],
    action_required: ['Action needed on your verification', 'We need a little more information to verify you.'],
    rejected: ['Verification unsuccessful', 'We couldn’t verify your identity. Review the details and try again.'],
  }
  const [title, body] = msg[status] ?? msg.not_started
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-warn-700/20 bg-warn-50 p-4 sm:p-5" role="status">
      <ShieldAlert className="size-6 shrink-0 text-warn-700" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink-900">{title}</p>
        <p className="text-sm text-ink-600">{body}</p>
      </div>
      {status !== 'pending_review' && (
        <Link to="/kyc" className="inline-flex h-10 items-center rounded-lg bg-ink-900 px-4 text-sm font-semibold text-white hover:bg-ink-700">
          {status === 'not_started' ? 'Start verification' : 'Continue'}
        </Link>
      )}
    </div>
  )
}

function SetupChecklist({ onboarding }: { onboarding: Onboarding }) {
  const c = onboarding.setupChecklist
  const items = [
    { done: c.salaryDateSet, label: 'Add your salary & payday', to: '/settings?tab=salary' },
    { done: c.hasWallet, label: 'Create a wallet', to: '/wallets?new=1' },
    { done: c.hasBeneficiary, label: 'Add a beneficiary', to: '/beneficiaries?new=1' },
    { done: c.hasSplitRule, label: 'Create a split rule', to: '/rules?new=1' },
  ]
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Complete your account setup</h2>
          <p className="text-sm text-ink-500">{items.filter((i) => i.done).length} of 4 done</p>
        </div>
        <span className="text-sm font-semibold text-brand-700">{onboarding.progress.percent}%</span>
      </div>
      <Progress value={onboarding.progress.percent} label="Account setup progress" className="mt-3" />
      <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((i) => (
          <li key={i.label}>
            <Link to={i.to} className={cn('flex h-full items-center gap-2 rounded-xl border px-3 py-3 text-sm',
              i.done ? 'border-brand-200 bg-brand-50 text-brand-900' : 'border-ink-200 hover:border-brand-600')}>
              <span className={cn('grid size-5 place-items-center rounded-full', i.done ? 'bg-brand-600 text-white' : 'border-2 border-ink-300')} aria-hidden>
                {i.done && <Check className="size-3" />}
              </span>
              <span className={cn(i.done && 'line-through decoration-brand-700/40')}>{i.label}</span>
              <span className="sr-only">{i.done ? '(done)' : '(to do)'}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}
