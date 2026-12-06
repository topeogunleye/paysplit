import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Bell, CheckCheck, Landmark, ShieldCheck, Split, Wallet, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useMarkAllRead, useMarkNotificationRead, useNotifications } from '@/api/hooks'
import type { AppNotification } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { Segmented } from '@/components/ui/Segmented'
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/States'
import { cn } from '@/lib/cn'
import { formatRelative, formatDateTime } from '@/lib/format'
import { notificationTarget } from './target'

function iconFor(type: string) {
  if (type.includes('fail') || type.includes('insufficient')) return [AlertTriangle, 'bg-danger-50 text-danger-700'] as const
  if (type.startsWith('kyc')) return [ShieldCheck, 'bg-brand-50 text-brand-700'] as const
  if (type.startsWith('split') || type.startsWith('setup')) return [Split, 'bg-info-50 text-info-700'] as const
  if (type.startsWith('salary')) return [Landmark, 'bg-brand-50 text-brand-700'] as const
  if (type.includes('wallet')) return [Wallet, 'bg-info-50 text-info-700'] as const
  return [Bell, 'bg-ink-100 text-ink-700'] as const
}

export default function NotificationsPage() {
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [page, setPage] = useState(1)
  const q = useNotifications({ page, limit: 15, unreadOnly: filter === 'unread' || undefined })
  const markRead = useMarkNotificationRead()
  const markAll = useMarkAllRead()
  const navigate = useNavigate()
  const unread = q.data?.unreadCount ?? 0

  function open(n: AppNotification) {
    if (!n.read) markRead.mutate(n.id)
    const to = notificationTarget(n)
    if (to) navigate(to)
  }

  return (
    <>
      <PageHeader title="Notifications" breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Notifications' }]} description={unread ? `${unread} unread` : 'You’re all caught up.'}
        actions={<Button variant="secondary" disabled={!unread} loading={markAll.isPending}
          onClick={() => markAll.mutate(undefined, { onSuccess: () => toast.success('All marked as read'), onError: (e) => toast.error(errorMessage(e)) })}>
          <CheckCheck className="size-4" aria-hidden /> Mark all as read
        </Button>} />
      <Card>
        <div className="px-5 pt-5">
          <Segmented label="Show notifications" value={filter} onChange={(v) => { setFilter(v); setPage(1) }}
            options={[{ value: 'all', label: 'All' }, { value: 'unread', label: `Unread${unread ? ` (${unread})` : ''}` }]} />
        </div>
        <div className="mt-4">
          {q.isPending ? <LoadingBlock label="Loading notifications" rows={5} />
            : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} />
            : q.data.data.length === 0 ? <EmptyState icon={<Bell className="size-6" />} title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
                description="We’ll let you know when salary arrives, splits run, or transfers need attention." />
            : (
              <>
                <ul className="divide-y divide-ink-200 border-t border-ink-200">
                  {q.data.data.map((n) => {
                    const [Icon, tone] = iconFor(n.type)
                    return (
                      <li key={n.id}>
                        <button type="button" onClick={() => open(n)} className={cn('flex w-full gap-3 px-5 py-4 text-left hover:bg-ink-50', !n.read && 'bg-brand-50/40')}>
                          <span className={cn('grid size-10 shrink-0 place-items-center rounded-full', tone)} aria-hidden><Icon className="size-5" /></span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-start justify-between gap-3">
                              <span className={cn('text-sm', n.read ? 'font-medium' : 'font-semibold')}>
                                {!n.read && <span className="sr-only">Unread: </span>}{n.title}
                              </span>
                              <time dateTime={n.createdAt} title={formatDateTime(n.createdAt)} className="shrink-0 text-xs text-ink-500">{formatRelative(n.createdAt)}</time>
                            </span>
                            {/* Rendered as text: notification bodies are never treated as HTML. */}
                            <span className="mt-0.5 block text-sm text-ink-600">{n.body}</span>
                          </span>
                          {!n.read && <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-brand-600" aria-hidden />}
                        </button>
                      </li>
                    )
                  })}
                </ul>
                <Pagination page={page} pages={q.data.pagination.pages} total={q.data.pagination.total} onPage={setPage} label="notifications" />
              </>
            )}
        </div>
      </Card>
    </>
  )
}
