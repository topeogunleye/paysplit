import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import * as DM from '@radix-ui/react-dropdown-menu'
import { MoreVertical, Pencil, Play, Plus, Split, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useDashboard, useDeleteRule, useRules, useRulesSummary, useRuns, useToggleRule } from '@/api/hooks'
import type { SplitRule } from '@/api/types'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/Dialog'
import { Money } from '@/components/ui/Money'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { SearchInput } from '@/components/ui/SearchInput'
import { Segmented } from '@/components/ui/Segmented'
import { Alert, EmptyState, ErrorState, LoadingBlock, Skeleton } from '@/components/ui/States'
import { Switch } from '@/components/ui/Switch'
import { cleanName, formatDateTime } from '@/lib/format'
import { useDebounced } from '@/lib/useDebounced'
import { AllocationBar } from './AllocationBar'
import { RuleFormDialog, type RulePreset } from './RuleFormDialog'
import { RunNowDialog } from './RunNowDialog'

type Filter = 'all' | 'active' | 'paused'

export default function RulesPage() {
  const [params, setParams] = useSearchParams()
  const [status, setStatus] = useState<Filter>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<SplitRule | undefined>()
  const [deleting, setDeleting] = useState<SplitRule | undefined>()
  const [runOpen, setRunOpen] = useState(false)
  const debounced = useDebounced(search)
  const q = useRules({ status, search: debounced || undefined, page, limit: 10 })
  const dash = useDashboard()

  // Deep links: /rules?new=1&destinationType=wallet&walletId=… (from "Save and create split rule")
  const creating = params.get('new') === '1'
  const preset: RulePreset = {
    destinationType: (params.get('destinationType') as RulePreset['destinationType']) ?? undefined,
    walletId: params.get('walletId') ?? undefined,
    beneficiaryId: params.get('beneficiaryId') ?? undefined,
    name: params.get('name') ?? undefined,
  }
  const formOpen = creating || !!editing
  const closeForm = () => { setEditing(undefined); if (creating) setParams({}, { replace: true }) }

  const verified = dash.data?.onboarding.kycStatus === 'approved'
  const canRun = verified && dash.data?.salaryAccount.status === 'active' && (dash.data?.splitAllocation.activeRules ?? 0) > 0

  return (
    <>
      <PageHeader title="Split rules" description="Decide where every payday’s money goes. Rules run in priority order."
        actions={<>
          <Button variant="secondary" onClick={() => setRunOpen(true)} disabled={!canRun}><Play className="size-4" aria-hidden /> Run now</Button>
          <Button onClick={() => setParams({ new: '1' })}><Plus className="size-4" aria-hidden /> New rule</Button>
        </>} />

      {dash.data && !verified && (
        <Alert tone="info" className="mb-6" title="Your rules are saved but won’t run yet"
          action={<Link to="/kyc" className="text-sm font-semibold underline">Verify identity</Link>}>
          Rules start moving money once your identity is verified.
        </Alert>
      )}

      <SummaryCard />

      <Card className="mt-6">
        <div className="flex flex-col gap-3 px-5 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Segmented label="Filter rules by status" value={status} onChange={(v) => { setStatus(v); setPage(1) }}
            options={[{ value: 'all', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' }]} />
          <SearchInput label="Search rules" value={search} onChange={(v) => { setSearch(v); setPage(1) }} />
        </div>
        <div className="mt-4">
          {q.isPending ? <LoadingBlock label="Loading rules" />
            : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} />
            : q.data.data.length === 0 ? (
              debounced || status !== 'all'
                ? <EmptyState title="No matching rules" description="Try a different search or filter." />
                : <EmptyState icon={<Split className="size-6" />} title="No split rules yet"
                    description="Create your first rule, e.g. save 10% to an emergency wallet or send ₦100,000 to family."
                    action={<Button onClick={() => setParams({ new: '1' })}><Plus className="size-4" aria-hidden /> Create a rule</Button>} />
            ) : (
              <>
                <RuleTable rules={q.data.data} onEdit={setEditing} onDelete={setDeleting} />
                <Pagination page={page} pages={q.data.pagination.pages} total={q.data.pagination.total} onPage={setPage} label="rules" />
              </>
            )}
        </div>
      </Card>

      <SplitHistory />

      <RuleFormDialog open={formOpen} onOpenChange={(o) => !o && closeForm()} rule={editing} preset={creating ? preset : undefined} />
      <DeleteRule rule={deleting} onClose={() => setDeleting(undefined)} />
      <RunNowDialog open={runOpen} onOpenChange={setRunOpen} balance={dash.data?.salaryAccount.balance ?? 0} />
    </>
  )
}

function SummaryCard() {
  const s = useRulesSummary()
  return (
    <Card>
      <CardHeader title="Salary allocation" description="How your active rules split one month’s salary." />
      <div className="p-5">
        {s.isPending ? <Skeleton className="h-24" />
          : s.isError ? <ErrorState compact error={s.error} onRetry={() => s.refetch()} />
          : (
            <>
              <dl className="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Figure label="Monthly salary" value={s.data.baselineSalary != null ? <Money kobo={s.data.baselineSalary} /> : <Link to="/settings?tab=salary" className="text-base text-brand-700 underline">Add salary</Link>} />
                <Figure label="Allocated" value={<Money kobo={s.data.totalAllocated} />} sub={`${s.data.allocatedPercent}%`} />
                <Figure label="Unallocated" value={<Money kobo={s.data.remainder} />} sub={`${s.data.remainderPercent}%`} />
                <Figure label="Active rules" value={s.data.activeRules} />
              </dl>
              {s.data.overAllocated && (
                <Alert tone="danger" className="mb-4" title="Your rules add up to more than your salary">
                  Lower an amount or pause a rule — otherwise lower-priority rules will be skipped.
                </Alert>
              )}
              {s.data.segments.length > 0 && <AllocationBar summary={s.data} />}
            </>
          )}
      </div>
    </Card>
  )
}

function Figure({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div>
      <dt className="text-xs font-medium tracking-wide text-ink-500 uppercase">{label}</dt>
      <dd className="mt-1 text-xl font-semibold">{value} {sub && <span className="text-sm font-normal text-ink-500">{sub}</span>}</dd>
    </div>
  )
}

function RuleToggle({ r }: { r: SplitRule }) {
  const toggle = useToggleRule()
  return (
    <Switch
      checked={r.status === 'active'}
      label={`${r.status === 'active' ? 'Pause' : 'Resume'} ${r.name}`}
      onCheckedChange={(on) => toggle.mutate({ id: r.id, status: on ? 'active' : 'paused' }, {
        onSuccess: () => toast.success(on ? `${r.name} resumed` : `${r.name} paused`),
        onError: (e) => toast.error(errorMessage(e)),
      })}
    />
  )
}

function RuleMenu({ r, onEdit, onDelete }: { r: SplitRule; onEdit: (r: SplitRule) => void; onDelete: (r: SplitRule) => void }) {
  return (
    <DM.Root>
      <DM.Trigger className="grid size-9 place-items-center rounded-md text-ink-500 hover:bg-ink-100" aria-label={`Actions for ${r.name}`}>
        <MoreVertical className="size-4" aria-hidden />
      </DM.Trigger>
      <DM.Portal>
        <DM.Content align="end" className="z-50 min-w-40 rounded-xl border border-ink-200 bg-white p-1.5 shadow-lg">
          <DM.Item onSelect={() => onEdit(r)} className="flex h-10 cursor-pointer items-center gap-2 rounded-md px-2.5 text-sm outline-none data-[highlighted]:bg-ink-100">
            <Pencil className="size-4" aria-hidden /> Edit
          </DM.Item>
          <DM.Item onSelect={() => onDelete(r)} className="flex h-10 cursor-pointer items-center gap-2 rounded-md px-2.5 text-sm text-danger-700 outline-none data-[highlighted]:bg-danger-50">
            <Trash2 className="size-4" aria-hidden /> Delete
          </DM.Item>
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  )
}

function RuleTable({ rules, onEdit, onDelete }: { rules: SplitRule[]; onEdit: (r: SplitRule) => void; onDelete: (r: SplitRule) => void }) {
  return (
    <>
    {/* Small screens: stacked cards so the toggle and actions stay reachable. */}
    <ul className="divide-y divide-ink-200 border-t border-ink-200 md:hidden">
      {rules.map((r) => (
        <li key={r.id} className="flex items-start gap-3 px-5 py-4">
          <Badge>#{r.priority}</Badge>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{r.name}</p>
            <p className="truncate text-xs text-ink-500">{r.destinationType === 'wallet' ? 'Wallet' : 'Beneficiary'} · {cleanName(r.destination.name)}</p>
            <p className="mt-1 text-sm font-semibold">{r.displayValue}{r.method === 'percentage' && <span className="font-normal text-ink-500"> ≈ <Money kobo={r.plannedAmount} /></span>}</p>
          </div>
          <RuleToggle r={r} />
          <RuleMenu r={r} onEdit={onEdit} onDelete={onDelete} />
        </li>
      ))}
    </ul>
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Split rules in priority order</caption>
        <thead className="border-y border-ink-200 bg-ink-50 text-xs font-medium tracking-wide text-ink-500 uppercase">
          <tr>
            <th scope="col" className="px-5 py-3">Priority</th>
            <th scope="col" className="px-3 py-3">Rule</th>
            <th scope="col" className="hidden px-3 py-3 md:table-cell">Allocation</th>
            <th scope="col" className="hidden px-3 py-3 lg:table-cell">This month</th>
            <th scope="col" className="px-3 py-3">Active</th>
            <th scope="col" className="px-5 py-3"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-200">
          {rules.map((r) => (
            <tr key={r.id} className="align-middle">
              <td className="px-5 py-3.5"><Badge>#{r.priority}</Badge></td>
              <td className="px-3 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: r.destination.color ?? '#98a2b3' }} aria-hidden />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink-900">{r.name}</p>
                    <p className="truncate text-xs text-ink-500">
                      {r.destinationType === 'wallet' ? 'Wallet' : 'Beneficiary'} · {cleanName(r.destination.name)}
                      <span className="md:hidden"> · {r.displayValue}</span>
                    </p>
                    {r.destination.paused && <p className="text-xs text-warn-700">Destination paused — this rule is skipped</p>}
                  </div>
                </div>
              </td>
              <td className="hidden px-3 py-3.5 md:table-cell">
                <p className="font-medium">{r.displayValue}</p>
                {r.method === 'percentage' && <p className="text-xs text-ink-500">≈ <Money kobo={r.plannedAmount} /></p>}
              </td>
              <td className="hidden px-3 py-3.5 lg:table-cell"><Money kobo={r.allocatedThisMonth} /></td>
              <td className="px-3 py-3.5">
                <RuleToggle r={r} />
              </td>
              <td className="px-5 py-3.5 text-right">
                <RuleMenu r={r} onEdit={onEdit} onDelete={onDelete} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  )
}

function DeleteRule({ rule, onClose }: { rule?: SplitRule; onClose: () => void }) {
  const del = useDeleteRule()
  return (
    <ConfirmDialog open={!!rule} onOpenChange={(o) => !o && onClose()}
      title={`Delete “${rule?.name}”?`}
      description="Future salaries won’t be split to this destination. Past transactions are kept."
      confirmLabel="Delete rule" loading={del.isPending}
      onConfirm={() => rule && del.mutate(rule.id, {
        onSuccess: () => { toast.success('Rule deleted'); onClose() },
        onError: (e) => toast.error(errorMessage(e)),
      })} />
  )
}

function SplitHistory() {
  const [page, setPage] = useState(1)
  const q = useRuns({ page, limit: 5 })
  return (
    <Card className="mt-6">
      <CardHeader title="Split history" description="Every automatic and manual run, newest first." />
      <div className="mt-3">
        {q.isPending ? <LoadingBlock rows={2} label="Loading split history" />
          : q.isError ? <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
          : q.data.data.length === 0 ? <EmptyState title="No splits yet" description="Your first split runs when your salary arrives." />
          : (
            <>
              <ul className="divide-y divide-ink-200 border-t border-ink-200">
                {q.data.data.map((r) => (
                  <li key={r.id}>
                    <Link to={`/split-runs/${r.id}`} className="flex flex-wrap items-center gap-3 px-5 py-3.5 hover:bg-ink-50">
                      <div className="min-w-0 flex-1 basis-48">
                        <p className="text-sm font-medium">{r.trigger === 'auto' ? 'Automatic split' : 'Run now'} of <Money kobo={r.baseAmount} /></p>
                        <p className="text-xs text-ink-500">{formatDateTime(r.createdAt)}{r.skipped.length > 0 && ` · ${r.skipped.length} skipped`}</p>
                      </div>
                      <span className="hidden text-right text-xs text-ink-600 sm:block">
                        <Money kobo={r.toWallets} /> to wallets<br /><Money kobo={r.toBeneficiaries} /> to beneficiaries
                      </span>
                      <StatusBadge status={r.status} />
                    </Link>
                  </li>
                ))}
              </ul>
              <Pagination page={page} pages={q.data.pagination.pages} total={q.data.pagination.total} onPage={setPage} label="runs" />
            </>
          )}
      </div>
    </Card>
  )
}
