import { useState } from 'react'
import { ArrowUpRight, Upload } from 'lucide-react'
import { StatusBadge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { SelectField, TextField } from '@/components/ui/Field'
import { Money } from '@/components/ui/Money'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { SearchInput } from '@/components/ui/SearchInput'
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/States'
import { formatDateTime } from '@/lib/format'
import { useDebounced } from '@/lib/useDebounced'
import { useAdminSalaryPayments } from './adminHooks'
import { SalaryPaymentReceiptModal } from './AdminOverviewPage'

export default function AdminSalaryPaymentsPage() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [selectedRef, setSelectedRef] = useState<string | undefined>()
  const debounced = useDebounced(search)

  const q = useAdminSalaryPayments({
    search: debounced || undefined,
    status: status || undefined,
    from: from || undefined,
    to: to || undefined,
    page,
    limit: 15,
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Salary Payments"
        breadcrumbs={[{ label: 'Dashboard', to: '/admin' }, { label: 'Salary Payments' }]}
      />

      <Card>
        <div className="space-y-4 px-5 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-ink-900">All Salary Payments</h2>
            <SearchInput label="Search salary payments" placeholder="Employee, email, or reference" value={search} onChange={(v) => { setSearch(v); setPage(1) }} />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <SelectField label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
              <option value="">Any status</option>
              <option value="success">Success</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="reversed">Reversed</option>
            </SelectField>
            <TextField label="From" type="date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1) }} />
            <TextField label="To" type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1) }} />
          </div>
        </div>

        <div className="mt-4">
          {q.isPending ? (
            <LoadingBlock rows={5} />
          ) : q.isError ? (
            <ErrorState error={q.error} onRetry={() => q.refetch()} />
          ) : q.data.data.length === 0 ? (
            <EmptyState title="No salary payments found" description="Try adjusting the search or date range." />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-y border-ink-150 bg-[#fbfbfb] text-xs font-medium text-ink-500">
                    <tr>
                      <th className="px-5 py-3 font-medium">Employee</th>
                      <th className="px-3 py-3 font-medium">Pay ID</th>
                      <th className="px-3 py-3 font-medium">Date</th>
                      <th className="px-3 py-3 font-medium">Status</th>
                      <th className="px-3 py-3 text-right font-medium">Amount</th>
                      <th className="px-5 py-3 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-150">
                    {q.data.data.map((p) => (
                      <tr key={p.reference} className="cursor-pointer hover:bg-ink-50" onClick={() => setSelectedRef(p.reference)}>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-50 text-[#33a7f5]" aria-hidden>
                              <ArrowUpRight className="size-4" />
                            </span>
                            <div>
                              <p className="font-medium text-ink-900">{p.employeeName}</p>
                              <p className="text-xs text-ink-500">{p.employeeEmail}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 font-mono text-xs text-ink-600">{p.reference}</td>
                        <td className="px-3 py-3.5 text-xs whitespace-nowrap text-ink-500">{formatDateTime(p.createdAt)}</td>
                        <td className="px-3 py-3.5"><StatusBadge status={p.status} /></td>
                        <td className="px-3 py-3.5 text-right font-semibold text-[#1b77b5] tabular"><Money kobo={p.amount} currency={p.currency} /></td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            aria-label={`View receipt ${p.reference}`}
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
              </div>
              <Pagination
                page={page}
                pages={q.data.pagination.pages}
                total={q.data.pagination.total}
                shown={q.data.data.length}
                onPage={setPage}
                label="payments"
              />
            </>
          )}
        </div>
      </Card>

      <SalaryPaymentReceiptModal reference={selectedRef} onClose={() => setSelectedRef(undefined)} />
    </div>
  )
}
