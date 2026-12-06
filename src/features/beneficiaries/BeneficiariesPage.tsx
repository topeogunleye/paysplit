import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Eye, Pause, Pencil, Play, Plus, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useBeneficiaries, useDeleteBeneficiary, useUpdateBeneficiary } from '@/api/hooks'
import type { Beneficiary } from '@/api/types'
import { Avatar } from '@/components/ui/Avatar'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/Dialog'
import { Pagination } from '@/components/ui/Pagination'
import { SearchInput } from '@/components/ui/SearchInput'
import { Segmented } from '@/components/ui/Segmented'
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/States'
import DestinationsPage from '@/features/destinations/DestinationsPage'
import { cleanName, formatDate } from '@/lib/format'
import { useDebounced } from '@/lib/useDebounced'
import { BeneficiaryFormDialog } from './BeneficiaryFormDialog'

export default function BeneficiariesPage() {
  return <DestinationsPage defaultTab="beneficiaries" />
}

export function BeneficiariesSection() {
  const [params, setParams] = useSearchParams()
  const [status, setStatus] = useState<'all' | 'active' | 'paused'>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [deleting, setDeleting] = useState<Beneficiary | undefined>()
  const debounced = useDebounced(search)
  const q = useBeneficiaries({ status, search: debounced || undefined, page, limit: 10 })
  const remove = useDeleteBeneficiary()
  const creating = params.get('new') === '1' || params.get('new') === 'beneficiary'

  function closeCreate() {
    const next = new URLSearchParams(params)
    next.delete('new')
    setParams(next, { replace: true })
  }

  return (
    <>
      <Card>
        <div className="flex flex-col gap-3 px-5 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-semibold text-ink-900">All Beneficiary</h2>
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
          {q.isPending ? (
            <LoadingBlock label="Loading beneficiaries" />
          ) : q.isError ? (
            <ErrorState error={q.error} onRetry={() => q.refetch()} />
          ) : q.data.data.length === 0 ? (
            debounced || status !== 'all' ? (
              <EmptyState title="No matching beneficiaries" description="Try a different search or filter." />
            ) : (
              <EmptyState
                icon={<Users className="size-6" />}
                title="No beneficiaries yet"
                description="Add family, your landlord or anyone you pay every month."
                action={
                  <Button onClick={() => setParams({ tab: 'beneficiaries', new: '1' })}>
                    <Plus className="size-4" aria-hidden /> Add beneficiary
                  </Button>
                }
              />
            )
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
                      <th className="px-3 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-150">
                    {q.data.data.map((b) => (
                      <BeneficiaryRow key={b.id} b={b} onDelete={() => setDeleting(b)} />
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
                label="beneficiaries"
              />
            </>
          )}
        </div>
      </Card>

      <BeneficiaryFormDialog open={creating} onOpenChange={(o) => !o && closeCreate()} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(undefined)}
        title={`Delete ${deleting ? cleanName(deleting.accountName) : 'beneficiary'}?`}
        description="Their split rule will be deleted too. Past transfers stay in your history."
        confirmLabel="Delete beneficiary"
        loading={remove.isPending}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting.id, {
            onSuccess: () => { toast.success('Beneficiary deleted'); setDeleting(undefined) },
            onError: (e) => toast.error(errorMessage(e)),
          })
        }
      />
    </>
  )
}

function BeneficiaryRow({ b, onDelete }: { b: Beneficiary; onDelete: () => void }) {
  const update = useUpdateBeneficiary(b.id)
  const name = cleanName(b.accountName)
  const [first, ...rest] = name.split(' ')
  const paused = b.status === 'paused'

  return (
    <tr className="hover:bg-ink-50">
      <td className="px-5 py-3.5">
        <Link to={`/beneficiaries/${b.id}`} className="flex items-center gap-2.5 font-medium text-ink-900 hover:underline">
          <Avatar first={first} last={rest.at(-1)} size={32} />
          <span className="truncate">{name}</span>
        </Link>
      </td>
      <td className="px-3 py-3.5 text-ink-700">{b.bankName}</td>
      <td className="px-3 py-3.5 font-mono text-xs text-ink-600 tabular">{b.maskedAccountNumber}</td>
      <td className="px-3 py-3.5"><Badge>{b.category.name}</Badge></td>
      <td className="px-3 py-3.5 text-xs text-ink-600">{b.nextSplitDate ? formatDate(b.nextSplitDate) : '—'}</td>
      <td className="px-3 py-3.5"><StatusBadge status={b.status} /></td>
      <td className="px-5 py-3.5">
        <div className="flex items-center justify-end gap-1">
          <Link to={`/beneficiaries/${b.id}`} aria-label={`View ${name}`} className="grid size-8 place-items-center rounded-lg text-ink-600 hover:bg-ink-100">
            <Eye className="size-4" aria-hidden />
          </Link>
          <button
            type="button"
            disabled={update.isPending}
            aria-label={paused ? `Resume ${name}` : `Pause ${name}`}
            onClick={() =>
              update.mutate(
                { status: paused ? 'active' : 'paused' },
                {
                  onSuccess: () => toast.success(paused ? `${name} resumed` : `${name} paused`),
                  onError: (e) => toast.error(errorMessage(e)),
                },
              )
            }
            className="grid size-8 place-items-center rounded-lg text-ink-600 hover:bg-ink-100"
          >
            {paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
          </button>
          <Link to={`/beneficiaries/${b.id}?edit=1`} aria-label={`Edit ${name}`} className="grid size-8 place-items-center rounded-lg text-ink-600 hover:bg-ink-100">
            <Pencil className="size-4" aria-hidden />
          </Link>
          <button
            type="button"
            aria-label={`Delete ${name}`}
            onClick={onDelete}
            className="grid size-8 place-items-center rounded-lg text-danger-600 hover:bg-danger-50"
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
      </td>
    </tr>
  )
}
