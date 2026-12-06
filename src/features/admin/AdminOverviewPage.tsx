import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowUpRight, ChevronRight, Eye, Upload } from 'lucide-react'
import { StatusBadge } from '@/components/ui/Badge'
import { Card, KpiCard } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { Money } from '@/components/ui/Money'
import { SearchInput } from '@/components/ui/SearchInput'
import { EmptyState, ErrorState, LoadingBlock, Skeleton } from '@/components/ui/States'
import { formatDate, formatDateTime } from '@/lib/format'
import { useDebounced } from '@/lib/useDebounced'
import { useAdminMe, useAdminOverview, useAdminSalaryPayment, useAdminSalaryPayments, useAdminUsers } from './adminHooks'

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good Morning'
  if (h < 18) return 'Good Afternoon'
  return 'Good Evening'
}

export default function AdminOverviewPage() {
  const me = useAdminMe()
  const ov = useAdminOverview()
  const [userSearch, setUserSearch] = useState('')
  const [paySearch, setPaySearch] = useState('')
  const [selectedRef, setSelectedRef] = useState<string | undefined>()

  const uDebounced = useDebounced(userSearch)
  const pDebounced = useDebounced(paySearch)

  const users = useAdminUsers({ search: uDebounced || undefined, limit: 6 })
  const payments = useAdminSalaryPayments({ search: pDebounced || undefined, limit: 6 })
  const [todayLabel] = useState(() =>
    new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date()),
  )

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink-900 sm:text-[28px]">
          {greeting()}, {me.data?.firstName ?? 'Admin'}!
        </h1>
        <p className="mt-1 text-sm text-ink-500">{todayLabel}</p>
      </header>

      {ov.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
        </div>
      ) : ov.isError ? (
        <Card><ErrorState error={ov.error} onRetry={() => ov.refetch()} /></Card>
      ) : (
        <section aria-label="Platform overview" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            to="/admin/users"
            label="Total Users"
            value={ov.data.totalUsers}
            sub="Enrolled Employees"
            action={<span className="font-semibold text-[#1f6493]">Browse/view all</span>}
          />
          <KpiCard
            to="/admin/users?verification=verified"
            label="Verified Users"
            value={ov.data.verifiedUsers}
            sub={`${ov.data.verificationRate}% verification rate`}
          />
          <KpiCard
            to="/admin/users?verification=unverified"
            label="Pending Verification"
            value={ov.data.pendingVerification}
            sub="Pending compliance ID review"
          />
          <KpiCard
            to="/admin/salary-payments"
            label="Total Salary Paid"
            value={<Money kobo={ov.data.totalSalaryPaid} />}
            sub={`disbursed to ${ov.data.paidUsersCount} employees`}
          />
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Recent Users Card */}
        <Card className="flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
            <h2 className="text-base font-semibold text-ink-900">Recent Users</h2>
            <SearchInput label="Search recent users" placeholder="Search" value={userSearch} onChange={setUserSearch} />
          </div>

          <div className="mt-4 flex-1 overflow-x-auto">
            {users.isPending ? (
              <LoadingBlock rows={4} />
            ) : users.isError ? (
              <ErrorState compact error={users.error} onRetry={() => users.refetch()} />
            ) : users.data.data.length === 0 ? (
              <EmptyState title="No users found" description="Enrolled users will appear here." />
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-y border-ink-150 bg-[#fbfbfb] text-xs font-medium text-ink-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Employee</th>
                    <th className="px-3 py-3 font-medium">Joined</th>
                    <th className="px-3 py-3 font-medium">Verification</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-150">
                  {users.data.data.map((u) => (
                    <tr key={u.id} className="hover:bg-ink-50">
                      <td className="px-5 py-3">
                        <Link to={`/admin/users/${u.id}`} className="block hover:underline">
                          <span className="block font-medium text-ink-900">{u.firstName} {u.lastName}</span>
                          <span className="block max-w-[170px] truncate text-xs text-ink-500">{u.email}</span>
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-xs whitespace-nowrap text-ink-600">{formatDate(u.joinedAt)}</td>
                      <td className="px-3 py-3 text-xs font-medium text-ink-700">
                        {u.kycStatus === 'approved' ? 'Verified' : u.kycStatus.replace(/_/g, ' ')}
                      </td>
                      <td className="px-3 py-3"><StatusBadge status={u.status} /></td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          to={`/admin/users/${u.id}`}
                          aria-label={`View ${u.firstName} ${u.lastName}`}
                          className="inline-grid size-8 place-items-center rounded-lg text-ink-600 hover:bg-ink-100"
                        >
                          <Eye className="size-4" aria-hidden />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-ink-150 px-5 py-3.5 text-xs text-ink-500">
            <span>{users.data ? `Showing ${users.data.data.length} of ${users.data.pagination.total} users` : ''}</span>
            <Link to="/admin/users" className="inline-flex items-center gap-1 font-semibold text-[#1b77b5] hover:text-[#1f6493] hover:underline">
              Browse all <ChevronRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </Card>

        {/* Recent Salary Payment Card */}
        <Card className="flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
            <h2 className="text-base font-semibold text-ink-900">Recent Salary payment</h2>
            <SearchInput label="Search salary payments" placeholder="Search" value={paySearch} onChange={setPaySearch} />
          </div>

          <div className="mt-4 flex-1 overflow-x-auto">
            {payments.isPending ? (
              <LoadingBlock rows={4} />
            ) : payments.isError ? (
              <ErrorState compact error={payments.error} onRetry={() => payments.refetch()} />
            ) : payments.data.data.length === 0 ? (
              <EmptyState title="No salary payments yet" description="Incoming salary credits across employees will appear here." />
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-y border-ink-150 bg-[#fbfbfb] text-xs font-medium text-ink-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Employee</th>
                    <th className="px-3 py-3 font-medium">Pay ID</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-3 py-3 text-right font-medium">Amount</th>
                    <th className="px-5 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-150">
                  {payments.data.data.map((p) => (
                    <tr key={p.reference} className="cursor-pointer hover:bg-ink-50" onClick={() => setSelectedRef(p.reference)}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-50 text-[#33a7f5]" aria-hidden>
                            <ArrowUpRight className="size-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink-900">{p.employeeName}</p>
                            <p className="max-w-[160px] truncate text-xs text-ink-500">{p.employeeEmail}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-ink-600">{p.reference}</td>
                      <td className="px-3 py-3"><StatusBadge status={p.status} /></td>
                      <td className="px-3 py-3 text-right font-semibold text-[#1b77b5] tabular">
                        <Money kobo={p.amount} currency={p.currency} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          aria-label={`Inspect payment ${p.reference}`}
                          onClick={(e) => { e.stopPropagation(); setSelectedRef(p.reference) }}
                          className="inline-grid size-8 place-items-center rounded-lg text-ink-600 hover:bg-ink-100"
                        >
                          <Upload className="size-4" aria-hidden />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-ink-150 px-5 py-3.5 text-xs text-ink-500">
            <span>{payments.data ? `Showing ${payments.data.data.length} of ${payments.data.pagination.total} payments` : ''}</span>
            <Link to="/admin/salary-payments" className="inline-flex items-center gap-1 font-semibold text-[#1b77b5] hover:text-[#1f6493] hover:underline">
              View Full Ledger <ChevronRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </Card>
      </div>

      <SalaryPaymentReceiptModal reference={selectedRef} onClose={() => setSelectedRef(undefined)} />
    </div>
  )
}

export function SalaryPaymentReceiptModal({ reference, onClose }: { reference?: string; onClose: () => void }) {
  const q = useAdminSalaryPayment(reference)
  const p = q.data

  return (
    <Dialog open={!!reference} onOpenChange={(o) => !o && onClose()} title="Salary Payment Receipt" size="md">
      {q.isPending ? (
        <LoadingBlock rows={3} />
      ) : q.isError ? (
        <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
      ) : p ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-ink-150 bg-[#f8fbff] p-4">
            <div>
              <p className="text-xs text-ink-500">Amount Paid</p>
              <p className="mt-1 text-2xl font-bold text-ink-900 tabular"><Money kobo={p.amount} currency={p.currency} /></p>
            </div>
            <StatusBadge status={p.status} />
          </div>
          <dl className="divide-y divide-ink-150 text-sm">
            <div className="flex justify-between py-2.5"><dt className="text-ink-500">Employee</dt><dd className="font-medium">{p.employeeName}</dd></div>
            {p.employeeEmail && <div className="flex justify-between py-2.5"><dt className="text-ink-500">Email</dt><dd>{p.employeeEmail}</dd></div>}
            <div className="flex justify-between py-2.5"><dt className="text-ink-500">Reference</dt><dd className="font-mono text-xs">{p.reference}</dd></div>
            {p.providerReference && <div className="flex justify-between py-2.5"><dt className="text-ink-500">Provider Ref</dt><dd className="font-mono text-xs">{p.providerReference}</dd></div>}
            {p.senderName && <div className="flex justify-between py-2.5"><dt className="text-ink-500">Employer / Sender</dt><dd>{p.senderName}</dd></div>}
            <div className="flex justify-between py-2.5"><dt className="text-ink-500">Date</dt><dd>{formatDateTime(p.createdAt)}</dd></div>
          </dl>
        </div>
      ) : null}
    </Dialog>
  )
}
