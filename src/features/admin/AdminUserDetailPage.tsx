import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, Check, ChevronRight, Copy, Wallet as WalletIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar } from '@/components/ui/Avatar'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Card, KpiCard } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { Money } from '@/components/ui/Money'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { Progress } from '@/components/ui/Progress'
import { SearchInput } from '@/components/ui/SearchInput'
import { Segmented } from '@/components/ui/Segmented'
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/States'
import { TX_TYPE_LABEL } from '@/features/transactions/labels'
import { cn } from '@/lib/cn'
import { cleanName, formatDate, formatDateTime } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { useDebounced } from '@/lib/useDebounced'
import { walletPalette } from '@/lib/walletTheme'
import {
  useAdminUser,
  useAdminUserBeneficiaries,
  useAdminUserSplitRules,
  useAdminUserTransaction,
  useAdminUserTransactions,
  useAdminUserVerification,
  useAdminUserWalletActivity,
  useAdminUserWallets,
} from './adminHooks'

type Tab = 'transactions' | 'split' | 'wallets' | 'beneficiary' | 'verification'

const TABS: { value: Tab; label: string }[] = [
  { value: 'transactions', label: 'Transactions' },
  { value: 'split', label: 'Split' },
  { value: 'wallets', label: 'Wallets' },
  { value: 'beneficiary', label: 'Beneficiary' },
  { value: 'verification', label: 'Profile & Verification' },
]

export default function AdminUserDetailPage() {
  const { id = '' } = useParams()
  const [tab, setTab] = useState<Tab>('transactions')
  const q = useAdminUser(id)

  const back = (
    <Link to="/admin/users" className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-ink-900">
      <ArrowLeft className="size-4" aria-hidden /> Manage Users
    </Link>
  )

  if (q.isPending) return <><PageHeader title="Employee" back={back} /><Card><LoadingBlock rows={5} /></Card></>
  if (q.isError) return <><PageHeader title="Employee" back={back} /><Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card></>

  const u = q.data
  const fullName = `${u.firstName} ${u.lastName}`.trim() || u.email

  return (
    <div className="space-y-6">
      <PageHeader
        title={fullName}
        breadcrumbs={[{ label: 'Dashboard', to: '/admin' }, { label: 'Manage Users', to: '/admin/users' }, { label: fullName }]}
        back={back}
      />

      {/* Profile Banner */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar first={u.firstName} last={u.lastName} size={52} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-ink-900">{fullName}</h2>
                <StatusBadge status={u.kycStatus === 'approved' ? 'verified' : u.kycStatus} />
              </div>
              <p className="mt-0.5 text-xs text-ink-500">
                {u.email} · Country: {u.country} · Joined: {formatDate(u.joinedAt)}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* 4 KPI Cards */}
      <section aria-label="Employee metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Active Wallet"
          value={u.activeWallets}
          sub={`Cumulative balance: ${formatMoney(u.cumulativeWalletBalance)}`}
        />
        <KpiCard
          label="Saved Beneficiaries"
          value={u.savedBeneficiaries}
          sub={`Across ${u.beneficiaryCategoriesCount} categories`}
        />
        <KpiCard label="Active Split Rule" value={u.activeSplitRules} sub="Configured rules" />
        <KpiCard label="Expected Salary Date" value={u.expectedSalaryDate ?? 'Not set'} sub="Payday schedule" />
      </section>

      {/* 5 Figma Sub-Navigation Tabs */}
      <div>
        <div role="tablist" aria-label="Employee sections" className="inline-flex flex-wrap gap-1 rounded-xl border border-ink-150 bg-ink-100 p-1">
          {TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={tab === t.value}
              onClick={() => setTab(t.value)}
              className={cn(
                'h-9 rounded-lg px-3.5 text-xs font-medium transition-colors sm:text-sm',
                tab === t.value ? 'bg-white font-semibold text-ink-900 shadow-xs' : 'text-ink-600 hover:text-ink-900',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-5">
          {tab === 'transactions' && <UserTransactionsTab userId={id} />}
          {tab === 'split' && <UserSplitTab userId={id} />}
          {tab === 'wallets' && <UserWalletsTab userId={id} />}
          {tab === 'beneficiary' && <UserBeneficiaryTab userId={id} />}
          {tab === 'verification' && <UserVerificationTab userId={id} />}
        </div>
      </div>
    </div>
  )
}

function UserTransactionsTab({ userId }: { userId: string }) {
  const [type, setType] = useState<'all' | 'wallet' | 'beneficiary'>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selectedRef, setSelectedRef] = useState<string | undefined>()
  const debounced = useDebounced(search)

  const q = useAdminUserTransactions(userId, { type, search: debounced || undefined, page, limit: 10 })

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
        <h3 className="text-base font-semibold text-ink-900">Financial Activity</h3>
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput label="Search user transactions" placeholder="Search" value={search} onChange={(v) => { setSearch(v); setPage(1) }} />
          <Segmented
            label="Filter financial activity"
            value={type}
            onChange={(v) => { setType(v); setPage(1) }}
            options={[
              { value: 'all', label: 'All' },
              { value: 'wallet', label: 'Wallet' },
              { value: 'beneficiary', label: 'Beneficiary' },
            ]}
          />
        </div>
      </div>

      <div className="mt-4">
        {q.isPending ? (
          <LoadingBlock rows={4} />
        ) : q.isError ? (
          <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
        ) : q.data.data.length === 0 ? (
          <EmptyState title="No financial activity" description="This user has no matching transactions." />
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
                  {q.data.data.map((t) => {
                    const incoming = t.signedAmount > 0
                    return (
                      <tr key={t.id} className="cursor-pointer hover:bg-ink-50" onClick={() => setSelectedRef(t.reference)}>
                        <td className="px-5 py-3.5 font-mono text-xs text-ink-700">{t.reference}</td>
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
                        <td className={cn('px-3 py-3.5 text-right font-semibold tabular', incoming ? 'text-success-700' : t.type === 'wallet' ? 'text-[#1b77b5]' : 'text-danger-600')}>
                          <Money kobo={t.signedAmount} currency={t.currency} signed />
                        </td>
                        <td className="pr-4 text-right text-ink-400"><ChevronRight className="ml-auto size-4" aria-hidden /></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pages={q.data.pagination.pages} total={q.data.pagination.total} shown={q.data.data.length} onPage={setPage} label="entries" />
          </>
        )}
      </div>

      <AdminTxReceiptDialog userId={userId} reference={selectedRef} onClose={() => setSelectedRef(undefined)} />
    </Card>
  )
}

function AdminTxReceiptDialog({ userId, reference, onClose }: { userId: string; reference?: string; onClose: () => void }) {
  const q = useAdminUserTransaction(userId, reference)
  const t = q.data
  return (
    <Dialog open={!!reference} onOpenChange={(o) => !o && onClose()} title="Transaction Details" size="md">
      {q.isPending ? <LoadingBlock rows={3} /> : q.isError ? <ErrorState compact error={q.error} onRetry={() => q.refetch()} /> : t ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-ink-150 bg-[#f8fbff] p-4">
            <div>
              <p className="text-xs text-ink-500">Total Amount</p>
              <p className="mt-1 text-2xl font-bold text-ink-900 tabular"><Money kobo={t.amount} currency={t.currency} /></p>
            </div>
            <StatusBadge status={t.status} />
          </div>
          <dl className="divide-y divide-ink-150 text-sm">
            <div className="flex justify-between py-2.5"><dt className="text-ink-500">Destination</dt><dd className="font-medium">{cleanName(t.recipient?.name ?? t.destination.name)}</dd></div>
            <div className="flex justify-between py-2.5"><dt className="text-ink-500">Type</dt><dd>{TX_TYPE_LABEL[t.type] ?? t.type}</dd></div>
            <div className="flex justify-between py-2.5"><dt className="text-ink-500">Reference</dt><dd className="font-mono text-xs">{t.reference}</dd></div>
            {t.providerReference && <div className="flex justify-between py-2.5"><dt className="text-ink-500">Provider Ref</dt><dd className="font-mono text-xs">{t.providerReference}</dd></div>}
            <div className="flex justify-between py-2.5"><dt className="text-ink-500">Timestamp</dt><dd>{formatDateTime(t.completedAt ?? t.createdAt)}</dd></div>
          </dl>
        </div>
      ) : null}
    </Dialog>
  )
}

function UserSplitTab({ userId }: { userId: string }) {
  const [status, setStatus] = useState<'all' | 'active' | 'paused'>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const debounced = useDebounced(search)
  const q = useAdminUserSplitRules(userId, { status, search: debounced || undefined, page, limit: 10 })

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
        <h3 className="text-base font-semibold text-ink-900">All Split Rules</h3>
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput label="Search split rules" placeholder="Search" value={search} onChange={(v) => { setSearch(v); setPage(1) }} />
          <Segmented
            label="Filter rules"
            value={status}
            onChange={(v) => { setStatus(v); setPage(1) }}
            options={[
              { value: 'all', label: 'All' },
              { value: 'active', label: 'Active' },
              { value: 'paused', label: 'Paused' },
            ]}
          />
        </div>
      </div>

      <div className="mt-4">
        {q.isPending ? <LoadingBlock rows={3} /> : q.isError ? <ErrorState compact error={q.error} onRetry={() => q.refetch()} /> : q.data.data.length === 0 ? (
          <EmptyState title="No split rules" description="No rules match this filter." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-y border-ink-150 bg-[#fbfbfb] text-xs font-medium text-ink-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Rule Name</th>
                    <th className="px-3 py-3 font-medium">Destination</th>
                    <th className="px-3 py-3 font-medium">Method</th>
                    <th className="px-3 py-3 font-medium">Date Created</th>
                    <th className="px-5 py-3 text-right font-medium">Allocated This Month</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-150">
                  {q.data.data.map((r) => (
                    <tr key={r.id}>
                      <td className="px-5 py-3.5 font-medium text-ink-900">{r.name} <StatusBadge status={r.status} /></td>
                      <td className="px-3 py-3.5 text-ink-700">{cleanName(r.destination.name)} ({r.destinationType})</td>
                      <td className="px-3 py-3.5 font-medium tabular">{r.displayValue}</td>
                      <td className="px-3 py-3.5 text-xs text-ink-500">{formatDateTime(r.createdAt)}</td>
                      <td className="px-5 py-3.5 text-right font-semibold tabular"><Money kobo={r.allocatedThisMonth} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pages={q.data.pagination.pages} total={q.data.pagination.total} shown={q.data.data.length} onPage={setPage} label="rules" />
          </>
        )}
      </div>
    </Card>
  )
}

function UserWalletsTab({ userId }: { userId: string }) {
  const [direction, setDirection] = useState<'all' | 'in' | 'out'>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const debounced = useDebounced(search)

  const wallets = useAdminUserWallets(userId)
  const activity = useAdminUserWalletActivity(userId, { direction, search: debounced || undefined, page, limit: 10 })

  return (
    <div className="space-y-6">
      {wallets.isPending ? (
        <LoadingBlock rows={2} />
      ) : wallets.isError ? (
        <Card><ErrorState compact error={wallets.error} onRetry={() => wallets.refetch()} /></Card>
      ) : wallets.data.length === 0 ? (
        <Card><EmptyState icon={<WalletIcon className="size-6" />} title="No wallets" description="This user has not created any wallets yet." /></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {wallets.data.map((w) => {
            const p = walletPalette(w.accentColor, w.accentHex)
            return (
              <div key={w.id} className={cn('rounded-2xl border p-5', p.bg, p.border)}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-xl text-white" style={{ background: p.iconBg }} aria-hidden>
                      <WalletIcon className="size-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink-900">{w.name}</p>
                      <p className="text-xs text-ink-500">{w.category?.name ?? 'Savings'}</p>
                    </div>
                  </div>
                  <p className="text-lg font-bold text-ink-900 tabular"><Money kobo={w.balance} currency={w.currency} /></p>
                </div>
                {w.targetAmount != null && (
                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-xs text-ink-600">
                      <span>Target: <Money kobo={w.targetAmount} /></span>
                      <span className="font-semibold text-ink-900">{w.progressPercent ?? 0}%</span>
                    </div>
                    <Progress value={w.progressPercent ?? 0} label={w.name} color={p.bar} showThumb />
                  </div>
                )}
                <p className="mt-3 text-xs text-ink-500">Created: {formatDate(w.createdAt)}</p>
              </div>
            )
          })}
        </div>
      )}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
          <h3 className="text-base font-semibold text-ink-900">All Wallet Activity</h3>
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
          {activity.isPending ? <LoadingBlock rows={3} /> : activity.isError ? <ErrorState compact error={activity.error} onRetry={() => activity.refetch()} /> : activity.data.data.length === 0 ? (
            <EmptyState title="No wallet activity" description="No movements match this filter." />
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
                      <th className="px-5 py-3 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-150">
                    {activity.data.data.map((t) => {
                      const amt = t.direction === 'in' ? t.amount : -t.amount
                      return (
                        <tr key={t.id}>
                          <td className="px-5 py-3.5 font-mono text-xs text-ink-700">{t.reference}</td>
                          <td className="px-3 py-3.5 font-medium text-ink-900">{cleanName(t.title)}</td>
                          <td className="px-3 py-3.5"><Badge>{TX_TYPE_LABEL[t.type] ?? t.type}</Badge></td>
                          <td className="px-3 py-3.5 text-xs text-ink-500">{formatDateTime(t.createdAt)}</td>
                          <td className="px-3 py-3.5"><StatusBadge status={t.status} /></td>
                          <td className={cn('px-5 py-3.5 text-right font-semibold tabular', amt > 0 ? 'text-success-700' : 'text-[#1b77b5]')}>
                            <Money kobo={amt} currency={t.currency} signed />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination page={page} pages={activity.data.pagination.pages} total={activity.data.pagination.total} shown={activity.data.data.length} onPage={setPage} label="entries" />
            </>
          )}
        </div>
      </Card>
    </div>
  )
}

function UserBeneficiaryTab({ userId }: { userId: string }) {
  const [status, setStatus] = useState<'all' | 'active' | 'paused'>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const debounced = useDebounced(search)
  const q = useAdminUserBeneficiaries(userId, { status, search: debounced || undefined, page, limit: 10 })

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
        <h3 className="text-base font-semibold text-ink-900">All Beneficiary</h3>
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput label="Search beneficiaries" placeholder="Search" value={search} onChange={(v) => { setSearch(v); setPage(1) }} />
          <Segmented
            label="Filter beneficiaries"
            value={status}
            onChange={(v) => { setStatus(v); setPage(1) }}
            options={[
              { value: 'all', label: 'All' },
              { value: 'active', label: 'Active' },
              { value: 'paused', label: 'Paused' },
            ]}
          />
        </div>
      </div>

      <div className="mt-4">
        {q.isPending ? <LoadingBlock rows={3} /> : q.isError ? <ErrorState compact error={q.error} onRetry={() => q.refetch()} /> : q.data.data.length === 0 ? (
          <EmptyState title="No beneficiaries" description="No saved recipients match this filter." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-y border-ink-150 bg-[#fbfbfb] text-xs font-medium text-ink-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Recipient / Entity</th>
                    <th className="px-3 py-3 font-medium">Bank Name</th>
                    <th className="px-3 py-3 font-medium">Account Number</th>
                    <th className="px-3 py-3 font-medium">Category</th>
                    <th className="px-3 py-3 font-medium">Next split</th>
                    <th className="px-5 py-3 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-150">
                  {q.data.data.map((b) => (
                    <tr key={b.id}>
                      <td className="px-5 py-3.5 font-medium text-ink-900">{cleanName(b.accountName)}</td>
                      <td className="px-3 py-3.5 text-ink-700">{b.bankName}</td>
                      <td className="px-3 py-3.5 font-mono text-xs text-ink-600">{b.maskedAccountNumber}</td>
                      <td className="px-3 py-3.5"><Badge>{b.category?.name ?? '—'}</Badge></td>
                      <td className="px-3 py-3.5 text-xs text-ink-600">{b.nextSplitDate ? formatDate(b.nextSplitDate) : '—'}</td>
                      <td className="px-5 py-3.5 text-right"><StatusBadge status={b.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pages={q.data.pagination.pages} total={q.data.pagination.total} shown={q.data.data.length} onPage={setPage} label="entries" />
          </>
        )}
      </div>
    </Card>
  )
}

function UserVerificationTab({ userId }: { userId: string }) {
  const q = useAdminUserVerification(userId)
  const [copied, setCopied] = useState(false)

  if (q.isPending) return <Card className="p-5"><LoadingBlock rows={4} /></Card>
  if (q.isError) return <Card className="p-5"><ErrorState compact error={q.error} onRetry={() => q.refetch()} /></Card>
  const v = q.data

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="space-y-4">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-ink-900">Account Details</h3>
          <div className="mt-3 rounded-xl border border-ink-150 bg-[#fbfbfb] p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs text-ink-500">Account Number:</p>
                <p className="mt-0.5 text-xl font-bold text-ink-900 tabular">{v.accountNumber ?? 'Not issued'}</p>
              </div>
              {v.accountNumber && (
                <button
                  type="button"
                  aria-label="Copy account number"
                  onClick={() => navigator.clipboard.writeText(v.accountNumber!).then(() => { setCopied(true); toast.success('Account number copied'); setTimeout(() => setCopied(false), 1800) }, () => {})}
                  className="grid size-7 place-items-center rounded-md hover:bg-ink-100"
                >
                  {copied ? <Check className="size-3.5 text-success-700" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
                </button>
              )}
            </div>
            <dl className="mt-3 space-y-1.5 text-xs">
              <div><dt className="text-ink-500">Account Name:</dt><dd className="font-semibold text-ink-900">{v.accountName ?? '—'}</dd></div>
              <div><dt className="text-ink-500">Bank Name:</dt><dd className="font-semibold text-ink-900">{v.bankName ?? '—'}</dd></div>
            </dl>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-semibold text-ink-900">Other Details</h3>
          <dl className="mt-3 space-y-2.5 text-xs">
            <div><dt className="text-ink-500">Salary Amount</dt><dd className="font-semibold text-ink-900">{v.salaryAmount != null ? formatMoney(v.salaryAmount) : '—'}</dd></div>
            <div><dt className="text-ink-500">Phone Number</dt><dd className="font-semibold text-ink-900">{v.phoneNumber ?? '—'}</dd></div>
            <div><dt className="text-ink-500">Government ID / BVN / NIN:</dt><dd className="font-mono font-semibold text-ink-900">{v.maskedIdNumber ?? '—'}</dd></div>
          </dl>
        </Card>
      </div>

      <Card className="p-5">
        <h3 className="text-base font-semibold text-ink-900">KYC Verification Checklist:</h3>
        {v.checklist.length === 0 ? (
          <EmptyState title="No verification records yet" description="KYC submissions will appear here." />
        ) : (
          <ul className="mt-4 space-y-3">
            {v.checklist.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink-150 p-4">
                <div>
                  <p className="text-sm font-semibold text-ink-900">{c.label}</p>
                  <p className="mt-0.5 text-xs text-ink-500">
                    Submitted: {c.submittedAt ? formatDate(c.submittedAt) : '—'}
                  </p>
                </div>
                <div className="text-right">
                  <StatusBadge status={c.status === 'passed' ? 'approved' : c.status} />
                  {c.reviewer && <p className="mt-1 text-[11px] text-ink-500">by: {c.reviewer}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
