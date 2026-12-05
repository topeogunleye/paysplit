import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ChevronRight, Plus, Users } from 'lucide-react'
import { useBeneficiaries } from '@/api/hooks'
import { StatusBadge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { SearchInput } from '@/components/ui/SearchInput'
import { Segmented } from '@/components/ui/Segmented'
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/States'
import { cleanName, formatDate } from '@/lib/format'
import { useDebounced } from '@/lib/useDebounced'
import { BeneficiaryFormDialog } from './BeneficiaryFormDialog'

export default function BeneficiariesPage() {
  const [params, setParams] = useSearchParams()
  const [status, setStatus] = useState<'all' | 'active' | 'paused'>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const debounced = useDebounced(search)
  const q = useBeneficiaries({ status, search: debounced || undefined, page, limit: 10 })
  const creating = params.get('new') === '1'

  return (
    <>
      <PageHeader title="Beneficiaries" description="People and businesses your salary pays automatically."
        actions={<Button onClick={() => setParams({ new: '1' })}><Plus className="size-4" aria-hidden /> Add beneficiary</Button>} />
      <Card>
        <div className="flex flex-col gap-3 px-5 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Segmented label="Filter beneficiaries" value={status} onChange={(v) => { setStatus(v); setPage(1) }}
            options={[{ value: 'all', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' }]} />
          <SearchInput label="Search beneficiaries" placeholder="Search name or bank" value={search} onChange={(v) => { setSearch(v); setPage(1) }} />
        </div>
        <div className="mt-4">
          {q.isPending ? <LoadingBlock label="Loading beneficiaries" />
            : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} />
            : q.data.data.length === 0 ? (
              debounced || status !== 'all' ? <EmptyState title="No matching beneficiaries" description="Try a different search or filter." />
                : <EmptyState icon={<Users className="size-6" />} title="No beneficiaries yet"
                    description="Add family, your landlord or anyone you pay every month."
                    action={<Button onClick={() => setParams({ new: '1' })}><Plus className="size-4" aria-hidden /> Add beneficiary</Button>} />
            ) : (
              <>
                <ul className="divide-y divide-ink-200 border-t border-ink-200">
                  {q.data.data.map((b) => {
                    const [first, ...rest] = cleanName(b.accountName).split(' ')
                    return (
                      <li key={b.id}>
                        <Link to={`/beneficiaries/${b.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-ink-50">
                          <Avatar first={first} last={rest.at(-1)} size={40} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{cleanName(b.accountName)}</p>
                            <p className="truncate text-xs text-ink-500">{b.bankName} · {b.maskedAccountNumber} · {b.category.name}</p>
                          </div>
                          <div className="hidden text-right text-xs text-ink-500 sm:block">
                            {b.nextSplitDate ? <>Next split<br /><span className="font-medium text-ink-700">{formatDate(b.nextSplitDate)}</span></> : 'No split rule'}
                          </div>
                          <StatusBadge status={b.status} />
                          <ChevronRight className="size-4 text-ink-300" aria-hidden />
                        </Link>
                      </li>
                    )
                  })}
                </ul>
                <Pagination page={page} pages={q.data.pagination.pages} total={q.data.pagination.total} onPage={setPage} label="beneficiaries" />
              </>
            )}
        </div>
      </Card>
      <BeneficiaryFormDialog open={creating} onOpenChange={(o) => !o && setParams({}, { replace: true })} />
    </>
  )
}
