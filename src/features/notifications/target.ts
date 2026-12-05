import type { AppNotification } from '@/api/types'

/** Where a notification should take the user, from its typed payload. */
export function notificationTarget(n: AppNotification): string | null {
  const d = (n.data ?? {}) as Record<string, unknown>
  if (typeof d.splitRunId === 'string') return `/split-runs/${d.splitRunId}`
  if (typeof d.transactionId === 'string') return `/transactions/${d.transactionId}`
  if (n.type.startsWith('kyc')) return '/kyc'
  if (n.type.startsWith('salary_account')) return '/account'
  if (n.type.startsWith('setup')) return '/rules'
  return null
}
