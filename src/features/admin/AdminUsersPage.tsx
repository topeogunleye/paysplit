import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Eye } from 'lucide-react'
import { Card, KpiCard } from '@/components/ui/Card'
import { Money } from '@/components/ui/Money'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { SearchInput } from '@/components/ui/SearchInput'
import { Segmented } from '@/components/ui/Segmented'
import { EmptyState, ErrorState, LoadingBlock, Skeleton } from '@/components/ui/States'
import { cn } from '@/lib/cn'
import { formatDateTime } from '@/lib/format'
import { useDebounced } from '@/lib/useDebounced'
import { useAdminOverview, useAdminUsers } from './adminHooks'

type VerificationFilter = 'all' | 'verified' | 'unverified'

export default function AdminUsersPage() {
  const [params, setParams] = useSearchParams()
  const rawVer = params.get('verification')
  const verification: VerificationFilter =
    rawVer === 'verified' ? 'verified' : rawVer === 'unverified' ? 'unverified' : 'all'
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const debounced = useDebounced(search)

  const ov = useAdminOverview()
  const q = useAdminUsers({ verification, search: debounced || undefined, page, limit: 10 })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Users"
        breadcrumbs={[{ label: 'Dashboard', to: '/admin' }, { label: 'Manage Users' }]}
      />

      {ov.isPending ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
      ) : ov.data ? (
        <section aria-label="User verification totals" className="grid gap-4 sm:grid-cols-3">
          <KpiCard label="Total Users" value={ov.data.totalUsers} sub="Enrolled Employees" />
          <KpiCard label="Verified Users" value={ov.data.verifiedUsers} sub={`${ov.data.verificationRate}% verification rate`} />
          <KpiCard label="Pending Verification" value={ov.data.pendingVerification} sub="Pending compliance ID review" />
        </section>
      ) : null}

      <Card>
        <div className="flex flex-col gap-3 px-5 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-semibold text-ink-900">All Employee</h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <SearchInput label="Search employees" placeholder="Search" value={search} onChange={(v) => { setSearch(v); setPage(1) }} />
            <Segmented
              label="Filter employees by verification"
              value={verification}
              onChange={(v) => {
                setPage(1)
                setParams(v === 'all' ? {} : { verification: v }, { replace: true })
              }}
              options={[
                { value: 'all', label: 'All' },
                { value: 'verified', label: 'Verified' },
                { value: 'unverified', label: 'Unverified' },
              ]}
            />
          </div>
        </div>

        <div className="mt-4">
          {q.isPending ? (
            <LoadingBlock rows={5} label="Loading employees" />
          ) : q.isError ? (
            <ErrorState error={q.error} onRetry={() => q.refetch()} />
          ) : q.data.data.length === 0 ? (
            <EmptyState title="No employees found" description="Try adjusting your search or verification filter." />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-y border-ink-150 bg-[#fbfbfb] text-xs font-medium text-ink-500">
                    <tr>
                      <th className="px-5 py-3 font-medium">Employee</th>
                      <th className="px-3 py-3 font-medium">Country</th>
                      <th className="px-3 py-3 font-medium">Date Joined</th>
                      <th className="px-3 py-3 font-medium">KYC Verification</th>
                      <th className="px-3 py-3 font-medium">Salary Account</th>
                      <th className="px-3 py-3 text-right font-medium">Total Amount paid</th>
                      <th className="px-3 py-3 font-medium">Pay date</th>
                      <th className="px-3 py-3 text-right font-medium">Salary Amount</th>
                      <th className="px-5 py-3 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-150">
                    {q.data.data.map((u) => {
                      const verified = u.kycStatus === 'approved'
                      return (
                        <tr key={u.id} className="hover:bg-ink-50">
                          <td className="px-5 py-3.5">
                            <Link to={`/admin/users/${u.id}`} className="block hover:underline">
                              <span className="block font-medium text-ink-900">{u.firstName} {u.lastName}</span>
                              <span className="block max-w-[170px] truncate text-xs text-ink-500">{u.email}</span>
                            </Link>
                          </td>
                          <td className="px-3 py-3.5 text-ink-700">{u.country}</td>
                          <td className="px-3 py-3.5 text-xs whitespace-nowrap text-ink-500">{formatDateTime(u.joinedAt)}</td>
                          <td className="px-3 py-3.5">
                            <span className={cn('block text-xs font-semibold', verified ? 'text-success-700' : 'text-warn-700')}>
                              {verified ? 'Verified' : u.kycStatus.replace(/_/g, ' ')}
                            </span>
                            <span className="block text-[11px] text-ink-500">{u.kycSummary}</span>
                          </td>
                          <td className="px-3 py-3.5">
                            <span className="block text-xs font-medium text-ink-900">{u.bankName ?? 'Not issued'}</span>
                            {u.maskedAccountNumber && (
                              <span className="block font-mono text-[11px] text-ink-500">{u.maskedAccountNumber} {u.currency}</span>
                            )}
                          </td>
                          <td className="px-3 py-3.5 text-right font-semibold text-ink-900 tabular">
                            <Money kobo={u.totalSalaryPaid} currency={u.currency} />
                          </td>
                          <td className="px-3 py-3.5 text-xs text-ink-600">{u.paydayLabel ?? '—'}</td>
                          <td className="px-3 py-3.5 text-right font-medium text-ink-900 tabular">
                            {u.salaryAmount != null ? <Money kobo={u.salaryAmount} currency={u.currency} /> : '—'}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center gap-2">
                              {u.paidThisCycle && <span className="text-xs font-semibold text-success-700">Paid</span>}
                              <Link
                                to={`/admin/users/${u.id}`}
                                aria-label={`Inspect ${u.firstName} ${u.lastName}`}
                                className="inline-grid size-8 place-items-center rounded-lg text-ink-600 hover:bg-ink-100"
                              >
                                <Eye className="size-4" aria-hidden />
                              </Link>
                            </div>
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
                label="employees"
              />
            </>
          )}
        </div>
      </Card>
    </div>
  )
}
