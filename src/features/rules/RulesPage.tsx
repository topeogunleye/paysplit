import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Pause, Pencil, Play, Plus, Split, Trash2 } from 'lucide-react'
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
      <PageHeader
        title="Split Rules"
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Split Rules' }]}
        actions={
          <>
            <Button variant="secondary" onClick={() => setRunOpen(true)} disabled={!canRun}>
              <Play className="size-4" aria-hidden /> Run now
            </Button>
            <Button onClick={() => setParams({ new: '1' })}>
              <Plus className="size-4" aria-hidden /> Add New Rule
            </Button>
          </>
        }
      />

      {dash.data && !verified && (
        <Alert
          tone="info"
          className="mb-6"
          title="Your rules are saved but won’t run yet"
          action={<Link to="/kyc" className="text-sm font-semibold underline">Verify identity</Link>}
        >
          Rules start moving money once your identity is verified.
        </Alert>
      )}

      <SummaryCard />

      <Card className="mt-6">
        <div className="flex flex-col gap-3 px-5 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-semibold text-ink-900">All Salary Rules</h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <SearchInput label="Search rules" placeholder="Search" value={search} onChange={(v) => { setSearch(v); setPage(1) }} />
            <Segmented
              label="Filter rules by status"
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
            <LoadingBlock label="Loading rules" />
          ) : q.isError ? (
            <ErrorState error={q.error} onRetry={() => q.refetch()} />
          ) : q.data.data.length === 0 ? (
            debounced || status !== 'all' ? (
              <EmptyState title="No matching rules" description="Try a different search or filter." />
            ) : (
              <EmptyState
                icon={<Split className="size-6" />}
                title="No split rules yet"
                description="Create your first rule, e.g. save 10% to an emergency wallet or send ₦100,000 to family."
                action={<Button onClick={() => setParams({ new: '1' })}><Plus className="size-4" aria-hidden /> Create a rule</Button>}
              />
            )
          ) : (
            <>
              <RuleTable rules={q.data.data} onEdit={setEditing} onDelete={setDeleting} />
              <Pagination
                page={page}
                pages={q.data.pagination.pages}
                total={q.data.pagination.total}
                shown={q.data.data.length}
                onPage={setPage}
                label="rules"
              />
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
    <div className="bg-kpi-tint rounded-2xl border border-[#e3effb] p-5 sm:p-6">
      {s.isPending ? (
        <Skeleton className="h-28" />
      ) : s.isError ? (
        <ErrorState compact error={s.error} onRetry={() => s.refetch()} />
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-ink-500">Monthly Salary Baseline</p>
              <p className="mt-1 text-3xl font-bold tracking-tight text-ink-900 tabular">
                {s.data.baselineSalary != null ? (
                  <Money kobo={s.data.baselineSalary} />
                ) : (
                  <Link to="/settings?tab=salary" className="text-lg font-semibold text-[#1b77b5] underline hover:text-[#1f6493]">Add salary</Link>
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-8">
              <div>
                <p className="text-xs font-medium text-ink-500">Total Allocated</p>
                <p className="mt-1 text-xl font-bold text-ink-900 tabular"><Money kobo={s.data.totalAllocated} /></p>
              </div>
              <div>
                <p className="text-xs font-medium text-ink-500">Spend Account Remainder</p>
                <p className="mt-1 text-xl font-bold text-success-700 tabular"><Money kobo={s.data.remainder} /></p>
              </div>
            </div>
          </div>

          <div className="mt-5 mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-ink-700">
              Allocation Progress: <strong className="text-ink-900">{s.data.allocatedPercent}% of Salary</strong>
            </span>
            <span className="text-ink-500 tabular">
              <Money kobo={s.data.remainder} /> unallocated
            </span>
          </div>

          {s.data.overAllocated && (
            <Alert tone="danger" className="mb-4" title="Your rules add up to more than your salary">
              Lower an amount or pause a rule — otherwise lower-priority rules will be skipped.
            </Alert>
          )}
          <AllocationBar summary={s.data} />
        </>
      )}
    </div>
  )
}

function RuleToggleButton({ r }: { r: SplitRule }) {
  const toggle = useToggleRule()
  const active = r.status === 'active'
  return (
    <button
      type="button"
      onClick={() =>
        toggle.mutate(
          { id: r.id, status: active ? 'paused' : 'active' },
          {
            onSuccess: () => toast.success(active ? `${r.name} paused` : `${r.name} resumed`),
            onError: (e) => toast.error(errorMessage(e)),
          },
        )
      }
      aria-label={`${active ? 'Pause' : 'Resume'} ${r.name}`}
      title={active ? 'Pause rule' : 'Resume rule'}
      className="grid size-8 place-items-center rounded-lg text-ink-600 hover:bg-ink-100"
    >
      {active ? <Pause className="size-4" aria-hidden /> : <Play className="size-4 text-[#33a7f5]" aria-hidden />}
    </button>
  )
}

function RuleTable({ rules, onEdit, onDelete }: { rules: SplitRule[]; onEdit: (r: SplitRule) => void; onDelete: (r: SplitRule) => void }) {
  const toggle = useToggleRule()

  return (
    <>
      {/* Small screens: stacked cards */}
      <ul className="divide-y divide-ink-150 border-t border-ink-150 md:hidden">
        {rules.map((r) => (
          <li key={r.id} className="flex items-start gap-3 px-5 py-4">
            <Badge>#{r.priority}</Badge>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-ink-900">{r.name}</p>
              <p className="truncate text-xs text-ink-500">
                {cleanName(r.destination.name)} ({r.destinationType === 'wallet' ? 'wallet' : 'beneficiary'})
              </p>
              <p className="mt-1 text-sm font-semibold tabular">
                {r.displayValue}
                {r.method === 'percentage' && <span className="font-normal text-ink-500"> · <Money kobo={r.allocatedThisMonth} /></span>}
              </p>
            </div>
            <Switch
              checked={r.status === 'active'}
              label={`${r.status === 'active' ? 'Pause' : 'Resume'} ${r.name}`}
              onCheckedChange={(on) =>
                toggle.mutate(
                  { id: r.id, status: on ? 'active' : 'paused' },
                  {
                    onSuccess: () => toast.success(on ? `${r.name} resumed` : `${r.name} paused`),
                    onError: (e) => toast.error(errorMessage(e)),
                  },
                )
              }
            />
            <button type="button" onClick={() => onEdit(r)} aria-label={`Edit ${r.name}`} className="grid size-8 place-items-center rounded-lg text-ink-600 hover:bg-ink-100">
              <Pencil className="size-4" aria-hidden />
            </button>
            <button type="button" onClick={() => onDelete(r)} aria-label={`Delete ${r.name}`} className="grid size-8 place-items-center rounded-lg text-danger-600 hover:bg-danger-50">
              <Trash2 className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>

      {/* Desktop Figma table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Split rules in priority order</caption>
          <thead className="border-y border-ink-150 bg-[#fbfbfb] text-xs font-medium text-ink-500">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">Rule Name</th>
              <th scope="col" className="px-3 py-3 font-medium">Destination</th>
              <th scope="col" className="px-3 py-3 font-medium">Method</th>
              <th scope="col" className="px-3 py-3 font-medium">Date Created</th>
              <th scope="col" className="px-3 py-3 font-medium">Allocated This Month</th>
              <th scope="col" className="px-5 py-3 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-150">
            {rules.map((r) => (
              <tr key={r.id} className="align-middle hover:bg-ink-50">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <span className="size-2 shrink-0 rounded-full" style={{ background: r.destination.color ?? '#33a7f5' }} aria-hidden />
                    <span className="font-medium text-ink-900">{r.name}</span>
                    <Badge>#{r.priority}</Badge>
                    {r.status === 'paused' && <StatusBadge status="paused" />}
                  </div>
                  {r.destination.paused && (
                    <p className="mt-0.5 pl-4 text-xs text-warn-700">Destination paused — skipped on split</p>
                  )}
                </td>
                <td className="px-3 py-3.5 text-ink-700">
                  {cleanName(r.destination.name)} ({r.destinationType === 'wallet' ? 'wallet' : 'beneficiary'})
                </td>
                <td className="px-3 py-3.5 font-medium text-ink-900 tabular">{r.displayValue}</td>
                <td className="px-3 py-3.5 text-xs whitespace-nowrap text-ink-500">{formatDateTime(r.createdAt)}</td>
                <td className="px-3 py-3.5 font-semibold text-ink-900 tabular"><Money kobo={r.allocatedThisMonth} /></td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center justify-end gap-1">
                    <RuleToggleButton r={r} />
                    <button
                      type="button"
                      onClick={() => onEdit(r)}
                      aria-label={`Edit ${r.name}`}
                      className="grid size-8 place-items-center rounded-lg text-ink-600 hover:bg-ink-100"
                    >
                      <Pencil className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(r)}
                      aria-label={`Delete ${r.name}`}
                      className="grid size-8 place-items-center rounded-lg text-danger-600 hover:bg-danger-50"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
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
    <ConfirmDialog
      open={!!rule}
      onOpenChange={(o) => !o && onClose()}
      title={`Delete “${rule?.name}”?`}
      description="Future salaries won’t be split to this destination. Past transactions are kept."
      confirmLabel="Delete rule"
      loading={del.isPending}
      onConfirm={() =>
        rule &&
        del.mutate(rule.id, {
          onSuccess: () => { toast.success('Rule deleted'); onClose() },
          onError: (e) => toast.error(errorMessage(e)),
        })
      }
    />
  )
}

function SplitHistory() {
  const [page, setPage] = useState(1)
  const q = useRuns({ page, limit: 5 })
  return (
    <Card className="mt-6">
      <CardHeader title="Split history" description="Every automatic and manual run, newest first." />
      <div className="mt-3">
        {q.isPending ? (
          <LoadingBlock rows={2} label="Loading split history" />
        ) : q.isError ? (
          <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
        ) : q.data.data.length === 0 ? (
          <EmptyState title="No splits yet" description="Your first split runs when your salary arrives." />
        ) : (
          <>
            <ul className="divide-y divide-ink-150 border-t border-ink-150">
              {q.data.data.map((r) => (
                <li key={r.id}>
                  <Link to={`/split-runs/${r.id}`} className="flex flex-wrap items-center gap-3 px-5 py-3.5 hover:bg-ink-50">
                    <div className="min-w-0 flex-1 basis-48">
                      <p className="text-sm font-medium text-ink-900">
                        {r.trigger === 'auto' ? 'Automatic split' : 'Run now'} of <Money kobo={r.baseAmount} />
                      </p>
                      <p className="text-xs text-ink-500">
                        {formatDateTime(r.createdAt)}{r.skipped.length > 0 && ` · ${r.skipped.length} skipped`}
                      </p>
                    </div>
                    <span className="hidden text-right text-xs text-ink-600 sm:block">
                      <Money kobo={r.toWallets} /> to wallets<br /><Money kobo={r.toBeneficiaries} /> to beneficiaries
                    </span>
                    <StatusBadge status={r.status} />
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination page={page} pages={q.data.pagination.pages} total={q.data.pagination.total} shown={q.data.data.length} onPage={setPage} label="runs" />
          </>
        )}
      </div>
    </Card>
  )
}
