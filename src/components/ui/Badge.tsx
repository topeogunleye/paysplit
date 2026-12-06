import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type Tone = 'neutral' | 'success' | 'warn' | 'danger' | 'info'
const tones: Record<Tone, string> = {
  neutral: 'bg-ink-100 text-ink-700',
  success: 'bg-success-50 text-success-700',
  warn: 'bg-warn-50 text-warn-700',
  danger: 'bg-danger-50 text-danger-700',
  info: 'bg-brand-50 text-brand-700',
}

export function Badge({ tone = 'neutral', children, className, dot }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', tones[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  )
}

const TX_STATUS: Record<string, [Tone, string]> = {
  success: ['success', 'Success'],
  pending: ['warn', 'Pending'],
  processing: ['warn', 'Processing'],
  retrying: ['warn', 'Retrying'],
  failed: ['danger', 'Failed'],
  reversed: ['info', 'Reversed'],
  active: ['success', 'Active'],
  paused: ['neutral', 'Paused'],
  completed: ['success', 'Completed'],
  approved: ['success', 'Approved'],
  verified: ['success', 'Verified'],
  partial: ['warn', 'Partial'],
  unavailable: ['danger', 'Unavailable'],
  available: ['success', 'Available'],
}

/** Status is always conveyed with text, never colour alone (WCAG 1.4.1). */
export function StatusBadge({ status, dot = false }: { status: string; dot?: boolean }) {
  const [tone, label] = TX_STATUS[status.toLowerCase()] ?? ['neutral', status.replace(/_/g, ' ')]
  return <Badge tone={tone} dot={dot}>{label}</Badge>
}
