import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Download, Printer, X } from 'lucide-react'
import { toast } from 'sonner'
import { errorMessage, isApiError } from '@/api/client'
import { transactionsApi } from '@/api/endpoints'
import { useTransactions } from '@/api/hooks'
import type { Transaction, TxFilters } from '@/api/types'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { SelectField, TextField } from '@/components/ui/Field'
import { Money } from '@/components/ui/Money'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { SearchInput } from '@/components/ui/SearchInput'
import { Segmented } from '@/components/ui/Segmented'
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/States'
import { cn } from '@/lib/cn'
import { saveBlob } from '@/lib/download'
import { cleanName, formatDate, formatDateTime } from '@/lib/format'
import { useDebounced } from '@/lib/useDebounced'
import { TX_TYPE_LABEL } from './labels'
import { TransactionReceiptModal } from './TransactionReceiptModal'

type TypeFilter = NonNullable<TxFilters['type']>

/** Filters live in the URL: shareable, survive refresh, and work with the back button. */
export default function TransactionsPage() {
  const [params, setParams] = useSearchParams()
  const get = (k: string) => params.get(k) ?? ''
  const [search, setSearch] = useState(get('search'))
  const debounced = useDebounced(search)
  const [exporting, setExporting] = useState(false)
  const [generatedAt] = useState(() => new Date())
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null)

  const filters: TxFilters = {
    type: (get('type') || 'all') as TypeFilter,
    direction: (get('direction') || 'all') as TxFilters['direction'],
    status: (get('status') || undefined) as TxFilters['status'],
    search: debounced || undefined,
    from: get('from') || undefined,
    to: get('to') || undefined,
  }
  const page = Number(get('page')) || 1
  const q = useTransactions({ ...filters, page, limit: 15 })

  function set(k: string, v: string) {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v); else next.delete(k)
    if (k !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }
  const hasFilters = ['direction', 'status', 'from', 'to'].some((k) => params.get(k)) || filters.type !== 'all' || !!debounced
  const dateError = filters.from && filters.to && filters.from > filters.to ? 'The start date must be before the end date.' : undefined

  async function exportCsv() {
    setExporting(true)
    try {
      const blob = await transactionsApi.exportCsv(filters)
      saveBlob(blob, `paysplit-statement-${new Date().toISOString().slice(0, 10)}.csv`)
      toast.success('Statement downloaded')
    } catch (err) {
      toast.error(isApiError(err) && err.status === 429 ? 'You’ve exported a few times in a row. Wait a minute and try again.' : errorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Transactions"
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Transactions' }]}
        actions={
          <div className="no-print flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="size-4" aria-hidden /> PDF statement
            </Button>
            <Button onClick={exportCsv} loading={exporting}>
              <Download className="size-4" aria-hidden /> Export Statement CSV
            </Button>
          </div>
        }
      />

      <p className="mb-4 hidden text-sm print:block">
        Statement{filters.from || filters.to ? ` · ${formatDate(filters.from)} – ${formatDate(filters.to ?? generatedAt)}` : ''} · generated {formatDate(generatedAt)}
      </p>

      <Card>
        <div className="no-print space-y-4 px-5 pt-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="text-base font-semibold text-ink-900">Transaction &amp; Splits History</h2>
            <div className="flex flex-wrap items-center gap-2.5">
              <SearchInput
                label="Search transactions"
                placeholder="Search"
                value={search}
                onChange={(v) => { setSearch(v); set('search', v) }}
              />
              <Segmented
                label="Transaction type"
                value={filters.type!}
                onChange={(v) => set('type', v === 'all' ? '' : v)}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'wallet', label: 'Wallet' },
                  { value: 'beneficiary', label: 'Beneficiary' },
                  { value: 'salary', label: 'Salary' },
                ]}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SelectField label="Direction" value={filters.direction} onChange={(e) => set('direction', e.target.value === 'all' ? '' : e.target.value)}>
              <option value="all">Money in &amp; out</option>
              <option value="in">Money in</option>
              <option value="out">Money out</option>
            </SelectField>
            <SelectField label="Status" value={filters.status ?? ''} onChange={(e) => set('status', e.target.value)}>
              <option value="">Any status</option>
              <option value="success">Success</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="reversed">Reversed</option>
            </SelectField>
            <TextField label="From" type="date" value={get('from')} max={get('to') || undefined} onChange={(e) => set('from', e.target.value)} />
            <TextField label="To" type="date" value={get('to')} min={get('from') || undefined} onChange={(e) => set('to', e.target.value)} error={dateError} />
          </div>

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={() => { setSearch(''); setParams({}, { replace: true }) }}>
              <X className="size-4" aria-hidden /> Clear filters
            </Button>
          )}
        </div>

        <div className="mt-4">
          {dateError ? (
            <EmptyState title="Check your dates" description={dateError} />
          ) : q.isPending ? (
            <LoadingBlock label="Loading transactions" rows={5} />
          ) : q.isError ? (
            <ErrorState error={q.error} onRetry={() => q.refetch()} />
          ) : q.data.data.length === 0 ? (
            hasFilters ? (
              <EmptyState title="No transactions match" description="Try widening the dates or clearing filters." />
            ) : (
              <EmptyState title="No transactions yet" description="When your salary arrives and is split, every movement shows up here." />
            )
          ) : (
            <div aria-busy={q.isFetching}>
              <p className="sr-only" aria-live="polite">{q.data.pagination.total} transactions found</p>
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
                      const incoming = t.signedAmount > 0
                      return (
                        <tr
                          key={t.id}
                          className="cursor-pointer transition-colors hover:bg-ink-50"
                          onClick={() => setSelectedTx(t)}
                        >
                          <td className="px-5 py-3.5 font-mono text-xs whitespace-nowrap text-ink-700">
                            <Link
                              to={`/transactions/${t.id}`}
                              onClick={(e) => { e.preventDefault(); e.stopPropagation(); setSelectedTx(t) }}
                              className="hover:underline"
                            >
                              {t.reference}
                            </Link>
                          </td>
                          <td className="px-3 py-3.5">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={cn(
                                  'grid size-7 shrink-0 place-items-center rounded-full',
                                  incoming ? 'bg-success-50 text-success-700' : t.type === 'wallet' ? 'bg-brand-50 text-[#33a7f5]' : 'bg-danger-50 text-danger-600',
                                )}
                                aria-hidden
                              >
                                {incoming ? <ArrowDownLeft className="size-3.5" /> : <ArrowUpRight className="size-3.5" />}
                              </span>
                              <span className="max-w-[220px] truncate font-medium text-ink-900">{cleanName(t.title)}</span>
                            </div>
                          </td>
                          <td className="px-3 py-3.5">
                            <Badge>{TX_TYPE_LABEL[t.type] ?? t.type}</Badge>
                          </td>
                          <td className="px-3 py-3.5 text-xs whitespace-nowrap text-ink-500">{formatDateTime(t.createdAt)}</td>
                          <td className="px-3 py-3.5"><StatusBadge status={t.status} /></td>
                          <td
                            className={cn(
                              'px-3 py-3.5 text-right font-semibold tabular',
                              incoming ? 'text-success-700' : t.type === 'wallet' ? 'text-[#1b77b5]' : 'text-danger-600',
                            )}
                          >
                            <Money kobo={t.signedAmount} currency={t.currency} signed />
                          </td>
                          <td className="pr-4 text-right text-ink-400">
                            <Link
                              to={`/transactions/${t.id}`}
                              onClick={(e) => e.stopPropagation()}
                              aria-label={`Open full receipt for ${cleanName(t.title)}`}
                              className="inline-grid size-8 place-items-center rounded-lg hover:bg-ink-100"
                            >
                              <ChevronRight className="size-4" aria-hidden />
                            </Link>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <div className="no-print">
                <Pagination
                  page={page}
                  pages={q.data.pagination.pages}
                  total={q.data.pagination.total}
                  shown={q.data.data.length}
                  onPage={(p) => set('page', String(p))}
                  label="activity entries"
                />
              </div>
            </div>
          )}
        </div>
      </Card>

      <TransactionReceiptModal transactionId={selectedTx?.id} onClose={() => setSelectedTx(null)} />
    </>
  )
}
